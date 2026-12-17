-- ============================================================================
-- Revisão cruzada nº 2, conferência (achados do Gemini confirmados pelo Claude no treino):
-- - Número de pedido "queimado": `marketing_opt_in: "abc"` falhava DEPOIS do nextval (visitante
--   fazia a numeração pular sem limite) e o logado sem admin gastava número ao tentar gravar pedido
--   direto (o default roda antes da regra de acesso). Agora os tipos são lidos antes e o default
--   passa por next_order_number(), que só entrega número a admin, ao robô (service_role) e ao dono.
-- - Oráculo: cupom desativado/vencido/esgotado/abaixo do mínimo e valores divergentes COM cupom
--   (ex.: "CAPRICHO10" com desconto 0 para saber se um telefone já pediu) davam exceção e não
--   contavam na cota. Agora respondem {erro} e contam.
-- - Telefone com mais de 30 caracteres era cortado antes de conferir (20 zeros + telefone virava
--   outro número e ganhava o desconto de 1º pedido de novo).
-- ============================================================================

CREATE OR REPLACE FUNCTION public.next_order_number()
RETURNS integer
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT (public.is_admin()
          OR coalesce(auth.role(), '') = 'service_role'
          OR session_user IN ('postgres', 'supabase_admin')) THEN
    RAISE EXCEPTION 'Sem permissão para criar pedido.' USING ERRCODE = '42501';
  END IF;
  RETURN nextval('public.orders_order_number_seq')::integer;
END;
$$;
REVOKE ALL ON FUNCTION public.next_order_number() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.next_order_number() TO authenticated, service_role;
ALTER TABLE public.orders ALTER COLUMN order_number SET DEFAULT public.next_order_number();
REVOKE ALL ON SEQUENCE public.orders_order_number_seq FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.place_order(p_order jsonb)
RETURNS TABLE (id text, order_number integer, erro text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
#variable_conflict use_column
DECLARE
  s public.store_settings%ROWTYPE;
  c public.coupons%ROWTYPE;
  v_dow integer := extract(dow FROM now() AT TIME ZONE 'America/Sao_Paulo')::integer;
  v_promos jsonb;
  v_paused jsonb;
  v_ip_hash text := public.client_ip_hash();
  v_name text := left(btrim(coalesce(p_order ->> 'customer_name', '')), 120);
  v_phone text := left(btrim(coalesce(p_order ->> 'customer_phone', '')), 30);
  v_delivery_type text := coalesce(p_order ->> 'delivery_type', '');
  v_payment text := coalesce(p_order ->> 'payment_method', '');
  v_neighborhood text := nullif(btrim(coalesce(p_order ->> 'neighborhood', '')), '');
  v_address text := nullif(left(btrim(coalesce(p_order ->> 'address', '')), 300), '');
  v_items jsonb := coalesce(p_order -> 'items', '[]'::jsonb);
  v_code text := upper(btrim(coalesce(p_order ->> 'coupon_code', '')));
  v_item jsonb;
  v_addon jsonb;
  v_slug text;
  v_size text;
  v_qty integer;
  v_price numeric;
  v_floor numeric;
  v_extra numeric;
  v_part numeric;
  v_match text[];
  v_raw text;
  v_coupon_erro text;
  v_opt_in boolean := coalesce(p_order -> 'marketing_opt_in' = 'true'::jsonb, false);
  v_client_subtotal numeric := CASE WHEN jsonb_typeof(p_order -> 'subtotal') = 'number'
    THEN (p_order ->> 'subtotal')::numeric END;
  v_client_discount numeric := CASE WHEN jsonb_typeof(p_order -> 'discount') = 'number'
    THEN (p_order ->> 'discount')::numeric WHEN p_order -> 'discount' IS NULL THEN 0 END;
  v_client_total numeric := CASE WHEN jsonb_typeof(p_order -> 'total') = 'number'
    THEN (p_order ->> 'total')::numeric END;
  v_pname text;
  v_pcategory text;
  v_crusts text;
  v_addons_out jsonb;
  v_addon_name text;
  v_items_out jsonb := '[]'::jsonb;
  v_subtotal numeric := 0;
  v_fee numeric := 0;
  v_discount numeric := 0;
  v_total numeric;
  v_id text;
  v_number integer;
BEGIN
  IF NOT public.is_store_open_now(10) THEN
    RAISE EXCEPTION 'A loja está fechada no momento e não está recebendo pedidos.';
  END IF;

  -- Limite: 10 pedidos por IP a cada 10 minutos (o IP é guardado só como hash, por 1 dia).
  -- IP: public.client_ip_hash() (cf-connecting-ip; senão o ÚLTIMO x-forwarded-for; IPv6 por /64)
  IF v_ip_hash IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext('order:' || v_ip_hash)); -- sem corrida entre contar e gravar
    DELETE FROM public.order_rate_limits WHERE created_at < now() - interval '1 day';
    IF (SELECT count(*) FROM public.order_rate_limits r
        WHERE r.ip_hash = v_ip_hash AND r.created_at > now() - interval '10 minutes') >= 10 THEN
      RAISE EXCEPTION 'Muitos pedidos em pouco tempo. Aguarde alguns minutos ou chame a loja no WhatsApp.';
    END IF;
  END IF;

  IF v_name = '' THEN RAISE EXCEPTION 'Informe seu nome.'; END IF;
  IF char_length(btrim(coalesce(p_order ->> 'customer_phone', ''))) > 30
     OR char_length(public.normalize_br_phone(v_phone)) NOT BETWEEN 10 AND 11 THEN
    RAISE EXCEPTION 'Informe um WhatsApp válido com DDD.';
  END IF;
  IF v_delivery_type NOT IN ('delivery', 'pickup') THEN RAISE EXCEPTION 'Tipo de entrega inválido.'; END IF;
  IF v_payment NOT IN ('pix', 'cartao', 'dinheiro') THEN RAISE EXCEPTION 'Forma de pagamento inválida.'; END IF;
  IF octet_length(p_order::text) > 60000
     OR jsonb_typeof(v_items) <> 'array'
     OR jsonb_array_length(v_items) NOT BETWEEN 1 AND 50 THEN
    RAISE EXCEPTION 'Carrinho inválido. Atualize a página e tente de novo.';
  END IF;

  SELECT * INTO s FROM public.store_settings WHERE id = 1;
  SELECT coalesce(o.day_promos, '{}'::jsonb), coalesce(o.paused_product_ids, '[]'::jsonb)
    INTO v_promos, v_paused
    FROM public.store_ops_public o WHERE o.id = 1;
  v_promos := coalesce(v_promos, '{}'::jsonb);
  v_paused := coalesce(v_paused, '[]'::jsonb);

  -- Itens: valida tamanho, disponibilidade e preço (sabor + borda + adicionais)
  FOR v_item IN SELECT value FROM jsonb_array_elements(v_items) LOOP
    v_slug := coalesce(v_item ->> 'slug', '');
    v_size := coalesce(v_item ->> 'size', 'unica');
    IF coalesce(v_item ->> 'qty', '') !~ '^[0-9]{1,2}$'
       OR coalesce(v_item ->> 'price', '') !~ '^[0-9]+(\.[0-9]+)?$' THEN
      RAISE EXCEPTION 'Carrinho inválido. Atualize a página e tente de novo.';
    END IF;
    v_qty := (v_item ->> 'qty')::integer;
    v_price := (v_item ->> 'price')::numeric;
    IF v_qty < 1
       OR jsonb_typeof(v_item) <> 'object'
       OR (v_item ? 'adicionais' AND jsonb_typeof(v_item -> 'adicionais') NOT IN ('array', 'null')) THEN
      RAISE EXCEPTION 'Carrinho inválido. Atualize a página e tente de novo.';
    END IF;

    IF v_slug LIKE 'meia-%' THEN
      IF v_size NOT IN ('broto', 'grande') THEN
        RAISE EXCEPTION 'Tamanho inválido para pizza meia-a-meia.';
      END IF;
      SELECT greatest(pair_prices.f1, pair_prices.f2),
             'Meio a Meio: ' || pair_prices.n1 || ' / ' || pair_prices.n2
        INTO v_floor, v_pname
        FROM (
          SELECT public.product_floor_price(p1, v_size, v_promos, v_dow) AS f1,
                 public.product_floor_price(p2, v_size, v_promos, v_dow) AS f2,
                 p1.name AS n1, p2.name AS n2
          FROM public.products p1
          JOIN public.products p2 ON v_slug = 'meia-' || p1.slug || '-' || p2.slug
          WHERE NOT (v_paused ? (p1.id::text)) AND NOT (v_paused ? (p2.id::text))
        ) pair_prices
        WHERE pair_prices.f1 IS NOT NULL AND pair_prices.f1 > 0
          AND pair_prices.f2 IS NOT NULL AND pair_prices.f2 > 0
        ORDER BY 1
        LIMIT 1;
      v_pcategory := 'meia-a-meia';
    ELSE
      IF v_size NOT IN ('broto', 'grande', 'unica') THEN
        RAISE EXCEPTION 'Tamanho inválido para o item "%".', v_item ->> 'name';
      END IF;
      SELECT public.product_floor_price(p, v_size, v_promos, v_dow), p.name, p.category
        INTO v_floor, v_pname, v_pcategory
        FROM public.products p
        WHERE p.slug = v_slug AND NOT (v_paused ? (p.id::text))
        LIMIT 1;
    END IF;
    IF v_floor IS NULL OR v_floor <= 0 THEN
      RAISE EXCEPTION 'O item "%" não está disponível nesse tamanho. Remova-o do carrinho.', v_item ->> 'name';
    END IF;

    -- Bordas: confere qualquer borda cadastrada citada no nome do item (evita bypass com parênteses extras)
    v_extra := 0;
    SELECT coalesce(sum(CASE WHEN v_size = 'broto' THEN cr.broto ELSE cr.grande END), 0),
           string_agg(btrim(cr.name), ', ' ORDER BY cr.name)
      INTO v_part, v_crusts
      FROM public.crusts cr
      WHERE char_length(btrim(cr.name)) > 0
        AND v_size IN ('broto', 'grande') -- borda só em pizza
        AND position(lower(btrim(cr.name)) IN lower(coalesce(v_item ->> 'name', ''))) > 0;
    v_extra := v_extra + coalesce(v_part, 0);

    -- Adicionais: exige available = true; grava nome e preço do banco
    v_addons_out := '[]'::jsonb;
    IF jsonb_typeof(v_item -> 'adicionais') = 'array' THEN
      FOR v_addon IN SELECT value FROM jsonb_array_elements(v_item -> 'adicionais') LOOP
        IF jsonb_typeof(v_addon) <> 'object' THEN
          RAISE EXCEPTION 'Carrinho inválido. Atualize a página e tente de novo.';
        END IF;
        v_part := NULL;
        v_addon_name := NULL;
        SELECT a.price, a.name INTO v_part, v_addon_name FROM public.addons a
          WHERE a.available = true
            AND lower(btrim(a.name)) = lower(btrim(coalesce(v_addon ->> 'name', '')))
          LIMIT 1;
        IF v_part IS NULL OR v_part < 0 THEN
          RAISE EXCEPTION 'O adicional "%" não está mais disponível. Atualize o carrinho.', v_addon ->> 'name';
        END IF;
        v_extra := v_extra + v_part;
        v_addons_out := v_addons_out || jsonb_build_array(jsonb_build_object('name', v_addon_name, 'price', v_part));
      END LOOP;
    END IF;

    -- Nem menos (fraude) nem mais (carrinho guardado com preço velho) que o cardápio de hoje
    IF abs(v_price - (v_floor + v_extra)) > 0.01 THEN
      RAISE EXCEPTION 'O preço de "%" mudou. Remova o item e adicione de novo.', v_item ->> 'name';
    END IF;
    v_subtotal := v_subtotal + v_price * v_qty;

    -- O que a cozinha lê vem do cardápio, não do navegador (achado do Gemini, revisão nº 2:
    -- pagava Salmão broto e a comanda dizia "Camarão Grande com borda")
    v_items_out := v_items_out || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'id', left(coalesce(v_item ->> 'id', ''), 200),
      'slug', v_slug,
      'name', v_pname || CASE WHEN v_crusts IS NOT NULL THEN ' (' || v_crusts || ')' ELSE '' END,
      'category', v_pcategory,
      'size', v_size,
      'qty', v_qty,
      'price', v_price,
      'adicionais', CASE WHEN jsonb_array_length(v_addons_out) > 0 THEN v_addons_out END,
      'obs', nullif(left(btrim(coalesce(v_item ->> 'obs', '')), 300), '')
    )));
  END LOOP;
  v_subtotal := round(v_subtotal, 2);

  -- Taxa de entrega vem do bairro ativo cadastrado
  IF v_delivery_type = 'delivery' THEN
    IF v_address IS NULL THEN RAISE EXCEPTION 'Informe o endereço de entrega.'; END IF;
    SELECT nb.fee INTO v_fee FROM public.delivery_neighborhoods nb
      WHERE nb.active = true
        AND lower(btrim(nb.name)) = lower(v_neighborhood)
      LIMIT 1;
    IF NOT FOUND THEN RAISE EXCEPTION 'Não entregamos nesse bairro. Escolha um bairro da lista.'; END IF;
    v_fee := round(coalesce(v_fee, 0), 2);
  ELSE
    v_fee := 0;
    v_address := NULL;
    v_neighborhood := NULL;
  END IF;

  -- Cupom (mesmas regras de validateAndCalculateCoupon)
  IF v_code <> '' THEN
    IF (s.site_media ->> 'couponsEnabled') = 'false' THEN
      RAISE EXCEPTION 'Cupons de desconto estão desativados no momento.';
    END IF;
    -- Mesma cota de tentativas da find_coupon: o place_order não pode virar oráculo de cupom
    IF v_ip_hash IS NOT NULL THEN
      PERFORM pg_advisory_xact_lock(hashtext('coupon_lookup:' || v_ip_hash));
      IF (SELECT count(*) FROM public.coupon_lookup_limits l
          WHERE l.ip_hash = v_ip_hash AND l.created_at > now() - interval '10 minutes') >= 30 THEN
        RAISE EXCEPTION 'Muitas tentativas de cupom. Aguarde alguns minutos e tente de novo.';
      END IF;
    END IF;
    SELECT * INTO c FROM public.coupons cp WHERE upper(btrim(cp.code)) = v_code LIMIT 1 FOR UPDATE;
    IF FOUND THEN
      IF NOT coalesce(c.active, false) THEN
        v_coupon_erro := 'Este cupom está desativado.';
      ELSIF c.expires_at IS NOT NULL AND c.expires_at < now() THEN
        v_coupon_erro := 'Este cupom expirou.';
      ELSIF c.max_uses IS NOT NULL AND c.uses_count >= c.max_uses THEN
        v_coupon_erro := 'Este cupom atingiu o limite máximo de usos.';
      ELSIF coalesce(c.max_uses_per_customer, 0) > 0 AND (
        SELECT count(*) FROM public.coupon_redemptions r
        WHERE r.coupon_code = v_code AND r.phone_hash = public.hash_br_phone(v_phone)
      ) >= c.max_uses_per_customer THEN
        v_coupon_erro := 'Você já atingiu o limite de usos deste cupom com este telefone.';
      ELSIF v_subtotal < coalesce(c.min_order_value, 0) THEN
        v_coupon_erro := format('Pedido mínimo de R$ %s para usar este cupom.', to_char(c.min_order_value, 'FM999990.00'));
      END IF;
      v_discount := CASE
        WHEN c.discount_type = 'percent'
          THEN least(v_subtotal, round(v_subtotal * coalesce(c.discount_value, 0) / 100, 2))
        ELSE least(v_subtotal, round(coalesce(c.discount_value, 0), 2))
      END;
    ELSIF coalesce(s.promo_popup_active, false)
      AND v_code = upper(btrim(coalesce(s.promo_popup_code, ''))) THEN
      -- "no seu primeiro pedido": vale só se o telefone nunca teve pedido (cancelado não conta).
      -- Trava por telefone: dois pedidos ao mesmo tempo (de IPs diferentes) não passam os dois.
      PERFORM pg_advisory_xact_lock(hashtext('popup:' || public.normalize_br_phone(v_phone)));
      IF EXISTS (
        SELECT 1 FROM public.orders o
        WHERE public.normalize_br_phone(o.customer_phone) = public.normalize_br_phone(v_phone)
          AND o.status <> 'cancelado'
      ) THEN
        v_coupon_erro := format('O cupom %s vale só no primeiro pedido.', v_code);
      END IF;
      v_raw := btrim(coalesce(s.promo_popup_discount, '10% OFF'));
      v_match := regexp_match(v_raw, '(\d+(?:[.,]\d+)?)\s*%');
      IF v_match IS NOT NULL THEN
        v_discount := round(v_subtotal * replace(v_match[1], ',', '.')::numeric / 100, 2);
      ELSE
        v_match := regexp_match(v_raw, '(\d+(?:[.,]\d+)?)');
        v_discount := CASE WHEN v_match IS NOT NULL
          THEN least(v_subtotal, replace(v_match[1], ',', '.')::numeric)
          ELSE round(v_subtotal * 0.1, 2) END;
      END IF;
    ELSE
      v_coupon_erro := 'Cupom inválido ou expirado.';
    END IF;

    -- Recusa que conta como tentativa: grava e responde SEM exceção (exceção desfaria a gravação
    -- e o chute sairia de graça — achado do Gemini, 26/11/2026)
    IF v_coupon_erro IS NOT NULL THEN
      IF v_ip_hash IS NOT NULL THEN
        INSERT INTO public.coupon_lookup_limits (ip_hash) VALUES (v_ip_hash);
      END IF;
      id := NULL;
      order_number := NULL;
      erro := v_coupon_erro;
      RETURN NEXT;
      RETURN;
    END IF;
  END IF;
  v_discount := least(v_subtotal, greatest(0, v_discount));
  v_total := round(greatest(0, v_subtotal - v_discount) + v_fee, 2);

  -- O que o cliente viu na tela tem que bater com o que o banco calculou
  IF abs(coalesce(v_client_subtotal, -1) - v_subtotal) > 0.02
     OR abs(coalesce(v_client_discount, -1) - v_discount) > 0.02
     OR abs(coalesce(v_client_total, -1) - v_total) > 0.02 THEN
    IF v_code = '' THEN
      RAISE EXCEPTION 'Os valores do carrinho mudaram. Atualize a página e confira o pedido.';
    END IF;
    IF v_ip_hash IS NOT NULL THEN
      INSERT INTO public.coupon_lookup_limits (ip_hash) VALUES (v_ip_hash);
    END IF;
    id := NULL;
    order_number := NULL;
    erro := 'Os valores do carrinho mudaram. Atualize a página e confira o pedido.';
    RETURN NEXT;
    RETURN;
  END IF;

  -- Só pedido aceito ocupa vaga no limite de pedidos (a trava do início segura a corrida até aqui).
  IF v_ip_hash IS NOT NULL THEN
    INSERT INTO public.order_rate_limits (ip_hash) VALUES (v_ip_hash);
  END IF;

  v_id := 'ord_' || replace(gen_random_uuid()::text, '-', '');
  v_number := nextval('public.orders_order_number_seq')::integer;

  INSERT INTO public.orders (
    id, order_number, customer_name, customer_phone, delivery_type, address, neighborhood,
    delivery_fee, subtotal, discount, coupon_code, total, payment_method, change_for,
    items, status, notes, marketing_opt_in
  ) VALUES (
    v_id, v_number, v_name, v_phone, v_delivery_type, v_address, v_neighborhood,
    v_fee, v_subtotal, v_discount, nullif(v_code, ''), v_total, v_payment,
    CASE WHEN v_payment = 'dinheiro' THEN nullif(left(btrim(coalesce(p_order ->> 'change_for', '')), 20), '') END,
    v_items_out, 'recebido', nullif(left(btrim(coalesce(p_order ->> 'notes', '')), 1000), ''),
    v_opt_in
  );

  PERFORM public.anonymize_old_orders();

  id := v_id;
  order_number := v_number;
  erro := NULL;
  RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION public.place_order(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_order(jsonb) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
