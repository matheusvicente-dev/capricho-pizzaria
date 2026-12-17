-- ============================================================================
-- Auditoria do painel (26/11/2026): correções de banco.
-- Compatível com o site já publicado (nada que ele usa é apagado aqui).
-- ============================================================================

-- 1. Número do pedido sempre vem do banco e não repete (achado 4: o painel calculava
--    "maior número que este navegador conhece + 1" e o banco aceitava número repetido).
ALTER TABLE public.orders ALTER COLUMN order_number SET DEFAULT nextval('public.orders_order_number_seq');
DROP INDEX IF EXISTS public.idx_orders_order_number;
CREATE UNIQUE INDEX idx_orders_order_number ON public.orders USING btree (order_number DESC);

-- 2. Motoboy e pós-venda gravados no próprio pedido (achado 11: um registro único regravado
--    inteiro por cada aparelho apagava o motoboy que outro aparelho tinha atribuído).
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS courier text,
  ADD COLUMN IF NOT EXISTS post_sale_sent_at timestamptz;
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_courier_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_courier_check
  CHECK (courier IS NULL OR char_length(courier) BETWEEN 1 AND 80);
UPDATE public.orders o SET courier = left(a.order_couriers ->> o.id, 80)
  FROM public.store_ops_admin a
  WHERE a.id = 1 AND a.order_couriers ? o.id AND o.courier IS NULL
    AND char_length(a.order_couriers ->> o.id) > 0;
UPDATE public.orders o SET post_sale_sent_at = now()
  FROM public.store_ops_admin a
  WHERE a.id = 1 AND a.sent_post_sale_orders ? o.id AND o.post_sale_sent_at IS NULL;
-- store_ops_admin.order_couriers / sent_post_sale_orders ficam sem uso; apagar depois do deploy.

-- 3. Busca por telefone (popup "primeiro pedido", exportar/anonimizar dados do cliente)
CREATE INDEX IF NOT EXISTS idx_orders_phone_norm
  ON public.orders USING btree (public.normalize_br_phone(customer_phone));

-- 4. Cancelar ou excluir pedido devolve o uso do cupom também ao limite total (achado 14).
--    Só devolve quando havia resgate gravado (é ele que prova que o uso foi contado).
CREATE OR REPLACE FUNCTION public.cleanup_coupon_redemption_on_cancel()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_code text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.coupon_redemptions WHERE order_id = OLD.id RETURNING coupon_code INTO v_code;
    IF v_code IS NOT NULL AND OLD.status IS DISTINCT FROM 'cancelado' THEN
      UPDATE public.coupons SET uses_count = uses_count - 1 WHERE code = v_code AND uses_count > 0;
    END IF;
    RETURN OLD;
  END IF;

  IF NEW.status = 'cancelado' AND OLD.status IS DISTINCT FROM 'cancelado' THEN
    DELETE FROM public.coupon_redemptions WHERE order_id = NEW.id RETURNING coupon_code INTO v_code;
    IF v_code IS NOT NULL THEN
      UPDATE public.coupons SET uses_count = uses_count - 1 WHERE code = v_code AND uses_count > 0;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_coupon_release_on_delete ON public.orders;
CREATE TRIGGER trg_coupon_release_on_delete BEFORE DELETE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.cleanup_coupon_redemption_on_cancel();

-- 5. site_media: cada gravação troca só as chaves que mandou. Antes, um aparelho com a tela
--    aberta havia horas regravava o site_media inteiro e desfazia, por exemplo, o "fechar loja"
--    feito no celular.
CREATE OR REPLACE FUNCTION public.merge_site_media()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF jsonb_typeof(OLD.site_media) = 'object' AND jsonb_typeof(NEW.site_media) = 'object' THEN
    NEW.site_media := OLD.site_media || NEW.site_media;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_merge_site_media ON public.store_settings;
CREATE TRIGGER trg_merge_site_media BEFORE UPDATE OF site_media ON public.store_settings
  FOR EACH ROW EXECUTE FUNCTION public.merge_site_media();

-- 6. place_order:
--    - preço do item tem que bater com o cardápio de hoje, nem menos nem mais (achado 13:
--      carrinho guardado com preço velho cobrava a mais);
--    - cupom do popup só no primeiro pedido do telefone (achado 9);
--    - "primeiro pedido" e "limite por telefone" respondem {erro} e contam como tentativa de
--      cupom, para não virar consulta ilimitada de "esse telefone já pediu aqui?".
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
  IF char_length(public.normalize_br_phone(v_phone)) < 10 THEN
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
    IF v_qty < 1 THEN RAISE EXCEPTION 'Carrinho inválido. Atualize a página e tente de novo.'; END IF;

    IF v_slug LIKE 'meia-%' THEN
      IF v_size NOT IN ('broto', 'grande') THEN
        RAISE EXCEPTION 'Tamanho inválido para pizza meia-a-meia.';
      END IF;
      SELECT min(greatest(pair_prices.f1, pair_prices.f2))
        INTO v_floor
        FROM (
          SELECT public.product_floor_price(p1, v_size, v_promos, v_dow) AS f1,
                 public.product_floor_price(p2, v_size, v_promos, v_dow) AS f2
          FROM public.products p1
          JOIN public.products p2 ON v_slug = 'meia-' || p1.slug || '-' || p2.slug
          WHERE NOT (v_paused ? (p1.id::text)) AND NOT (v_paused ? (p2.id::text))
        ) pair_prices
        WHERE pair_prices.f1 IS NOT NULL AND pair_prices.f1 > 0
          AND pair_prices.f2 IS NOT NULL AND pair_prices.f2 > 0;
    ELSE
      IF v_size NOT IN ('broto', 'grande', 'unica') THEN
        RAISE EXCEPTION 'Tamanho inválido para o item "%".', v_item ->> 'name';
      END IF;
      SELECT public.product_floor_price(p, v_size, v_promos, v_dow)
        INTO v_floor
        FROM public.products p
        WHERE p.slug = v_slug AND NOT (v_paused ? (p.id::text))
        LIMIT 1;
    END IF;
    IF v_floor IS NULL OR v_floor <= 0 THEN
      RAISE EXCEPTION 'O item "%" não está disponível nesse tamanho. Remova-o do carrinho.', v_item ->> 'name';
    END IF;

    -- Bordas: confere qualquer borda cadastrada citada no nome do item (evita bypass com parênteses extras)
    v_extra := 0;
    SELECT coalesce(sum(CASE WHEN v_size = 'broto' THEN cr.broto ELSE cr.grande END), 0)
      INTO v_part
      FROM public.crusts cr
      WHERE char_length(btrim(cr.name)) > 0
        AND position(lower(btrim(cr.name)) IN lower(coalesce(v_item ->> 'name', ''))) > 0;
    v_extra := v_extra + coalesce(v_part, 0);

    -- Adicionais: exige available = true
    IF jsonb_typeof(v_item -> 'adicionais') = 'array' THEN
      FOR v_addon IN SELECT value FROM jsonb_array_elements(v_item -> 'adicionais') LOOP
        v_part := NULL;
        SELECT a.price INTO v_part FROM public.addons a
          WHERE a.available = true
            AND lower(btrim(a.name)) = lower(btrim(coalesce(v_addon ->> 'name', '')))
          LIMIT 1;
        IF v_part IS NULL OR v_part < 0 THEN
          RAISE EXCEPTION 'O adicional "%" não está mais disponível. Atualize o carrinho.', v_addon ->> 'name';
        END IF;
        v_extra := v_extra + v_part;
      END LOOP;
    END IF;

    -- Nem menos (fraude) nem mais (carrinho guardado com preço velho) que o cardápio de hoje
    IF abs(v_price - (v_floor + v_extra)) > 0.01 THEN
      RAISE EXCEPTION 'O preço de "%" mudou. Remova o item e adicione de novo.', v_item ->> 'name';
    END IF;
    v_subtotal := v_subtotal + v_price * v_qty;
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
      IF NOT coalesce(c.active, false) THEN RAISE EXCEPTION 'Este cupom está desativado.'; END IF;
      IF c.expires_at IS NOT NULL AND c.expires_at < now() THEN RAISE EXCEPTION 'Este cupom expirou.'; END IF;
      IF c.max_uses IS NOT NULL AND c.uses_count >= c.max_uses THEN
        RAISE EXCEPTION 'Este cupom atingiu o limite máximo de usos.';
      END IF;
      IF coalesce(c.max_uses_per_customer, 0) > 0 AND (
        SELECT count(*) FROM public.coupon_redemptions r
        WHERE r.coupon_code = v_code AND r.phone_hash = public.hash_br_phone(v_phone)
      ) >= c.max_uses_per_customer THEN
        v_coupon_erro := 'Você já atingiu o limite de usos deste cupom com este telefone.';
      END IF;
      IF v_coupon_erro IS NULL AND v_subtotal < coalesce(c.min_order_value, 0) THEN
        RAISE EXCEPTION 'Pedido mínimo de R$ % para usar este cupom.', to_char(c.min_order_value, 'FM999990.00');
      END IF;
      v_discount := CASE
        WHEN c.discount_type = 'percent'
          THEN least(v_subtotal, round(v_subtotal * coalesce(c.discount_value, 0) / 100, 2))
        ELSE least(v_subtotal, round(coalesce(c.discount_value, 0), 2))
      END;
    ELSIF coalesce(s.promo_popup_active, false)
      AND v_code = upper(btrim(coalesce(s.promo_popup_code, ''))) THEN
      -- "no seu primeiro pedido": vale só se o telefone nunca teve pedido (cancelado não conta)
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
  IF abs(coalesce((p_order ->> 'subtotal')::numeric, -1) - v_subtotal) > 0.02
     OR abs(coalesce((p_order ->> 'discount')::numeric, 0) - v_discount) > 0.02
     OR abs(coalesce((p_order ->> 'total')::numeric, -1) - v_total) > 0.02 THEN
    RAISE EXCEPTION 'Os valores do carrinho mudaram. Atualize a página e confira o pedido.';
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
    v_items, 'recebido', nullif(left(btrim(coalesce(p_order ->> 'notes', '')), 1000), ''),
    coalesce((p_order ->> 'marketing_opt_in')::boolean, false)
  );

  PERFORM public.anonymize_old_orders();

  id := v_id;
  order_number := v_number;
  erro := NULL;
  RETURN NEXT;
END;
$$;

-- 7. Código morto: ninguém chama mais (o número vem do default da coluna; limite por telefone
--    fica no place_order).
DROP FUNCTION IF EXISTS public.get_coupon_customer_uses(text, text);
DROP FUNCTION IF EXISTS public.get_next_order_number();

-- 8. Privilégio mínimo nas funções novas/alteradas
REVOKE ALL ON FUNCTION public.place_order(jsonb), public.cleanup_coupon_redemption_on_cancel(),
  public.merge_site_media()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_order(jsonb) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
