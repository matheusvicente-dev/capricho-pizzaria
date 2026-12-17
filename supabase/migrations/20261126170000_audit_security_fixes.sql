-- ============================================================================
-- AUDITORIA DE SEGURANÇA — CORREÇÕES PÓS-HARDENING
-- Corrige achados da revisão adversarial sobre place_order, product_floor_price,
-- privilégios de anon e chave primária de order_rate_limits:
--   1. product_floor_price: remove coalesce(..., 0) que permitia comprar pizzas
--      com size='unica' ou bebidas com size='broto'/'grande' por R$ 0,00.
--   2. place_order: valida tamanho permitido, rejeita meia-a-meia com item sem
--      preço no tamanho, detecta bordas em qualquer posição do nome (impede
--      bypass via parênteses extras), exige addons.available = true e
--      delivery_neighborhoods.active = true, e usa cf-connecting-ip (ou o último
--      valor do x-forwarded-for) no limite de pedidos por IP.
--   3. order_rate_limits: adiciona chave primária (lint no_primary_key).
--   4. Privilégio mínimo: revoga EXECUTE de anon em is_admin() e
--      get_next_order_number(), e revoga acesso direto de anon à sequência
--      orders_order_number_seq.
-- ============================================================================

-- 1. Chave primária em order_rate_limits
ALTER TABLE public.order_rate_limits
  ADD COLUMN IF NOT EXISTS id bigint GENERATED ALWAYS AS IDENTITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.order_rate_limits'::regclass
      AND contype = 'p'
  ) THEN
    ALTER TABLE public.order_rate_limits
      ADD CONSTRAINT order_rate_limits_pkey PRIMARY KEY (id);
  END IF;
END $$;

-- 2. Menor preço legítimo do produto no tamanho: retorna NULL se tamanho inválido/ausente
CREATE OR REPLACE FUNCTION public.product_floor_price(
  p public.products, p_size text, p_promos jsonb, p_dow integer
)
RETURNS numeric
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN x.base IS NULL OR x.base <= 0 THEN NULL
    WHEN x.promo IS NOT NULL
      AND (x.promo -> 'days') @> to_jsonb(p_dow)
      AND coalesce((x.promo ->> 'discountPercent')::numeric, 0) > 0
      AND coalesce((x.promo ->> 'discountPercent')::numeric, 0) < 100
    THEN round(x.base * (1 - (x.promo ->> 'discountPercent')::numeric / 100), 2)
    ELSE x.base
  END
  FROM (
    SELECT CASE p_size
             WHEN 'broto' THEN p.broto
             WHEN 'grande' THEN p.grande
             WHEN 'unica' THEN p.price
             ELSE NULL
           END AS base,
           p_promos -> (p.id::text) AS promo
  ) x;
$$;

-- 3. place_order endurecida
CREATE OR REPLACE FUNCTION public.place_order(p_order jsonb)
RETURNS TABLE (id text, order_number integer)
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
  v_headers jsonb;
  v_ip text;
  v_ip_hash text;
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
  -- IP do cliente: cf-connecting-ip é gravado pelo Cloudflare (forjar dá erro 1000).
  -- No x-forwarded-for o cliente controla o INÍCIO da lista; só o último valor vem do proxy.
  -- Testado em 26/11/2026: x-real-ip não chega ao banco, por isso não é usado.
  v_headers := coalesce(nullif(current_setting('request.headers', true), '')::jsonb, '{}'::jsonb);
  v_ip := coalesce(
    nullif(btrim(v_headers ->> 'cf-connecting-ip'), ''),
    nullif(btrim((regexp_split_to_array(coalesce(v_headers ->> 'x-forwarded-for', ''), '\s*,\s*'))[
      array_length(regexp_split_to_array(coalesce(v_headers ->> 'x-forwarded-for', ''), '\s*,\s*'), 1)]), '')
  );
  IF coalesce(v_ip, '') <> '' THEN
    v_ip_hash := encode(sha256(convert_to(v_ip, 'UTF8')), 'hex');
    DELETE FROM public.order_rate_limits WHERE created_at < now() - interval '1 day';
    IF (SELECT count(*) FROM public.order_rate_limits r
        WHERE r.ip_hash = v_ip_hash AND r.created_at > now() - interval '10 minutes') >= 10 THEN
      RAISE EXCEPTION 'Muitos pedidos em pouco tempo. Aguarde alguns minutos ou chame a loja no WhatsApp.';
    END IF;
    INSERT INTO public.order_rate_limits (ip_hash) VALUES (v_ip_hash);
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

  -- Itens: valida tamanho, disponibilidade e preço mínimo (sabor + borda + adicionais)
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

    IF v_price + 0.01 < v_floor + v_extra THEN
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
        RAISE EXCEPTION 'Você já atingiu o limite de usos deste cupom com este telefone.';
      END IF;
      IF v_subtotal < coalesce(c.min_order_value, 0) THEN
        RAISE EXCEPTION 'Pedido mínimo de R$ % para usar este cupom.', to_char(c.min_order_value, 'FM999990.00');
      END IF;
      v_discount := CASE
        WHEN c.discount_type = 'percent'
          THEN least(v_subtotal, round(v_subtotal * coalesce(c.discount_value, 0) / 100, 2))
        ELSE least(v_subtotal, round(coalesce(c.discount_value, 0), 2))
      END;
    ELSIF coalesce(s.promo_popup_active, false)
      AND v_code = upper(btrim(coalesce(s.promo_popup_code, ''))) THEN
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
      RAISE EXCEPTION 'Cupom inválido ou expirado.';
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
  RETURN NEXT;
END;
$$;

-- 4. Privilégio mínimo: anon não precisa chamar is_admin(), get_next_order_number() nem ler a sequência
REVOKE ALL ON FUNCTION public.product_floor_price(public.products, text, jsonb, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.place_order(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_order(jsonb) TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.get_next_order_number() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_next_order_number() TO authenticated;

REVOKE ALL ON SEQUENCE public.orders_order_number_seq FROM anon;
GRANT USAGE, SELECT ON SEQUENCE public.orders_order_number_seq TO authenticated;

NOTIFY pgrst, 'reload schema';
