-- ============================================================================
-- ENDURECIMENTO DE SEGURANÇA + LGPD
-- Pode ser aplicada com o site antigo no ar: só ADICIONA o caminho novo de pedidos
-- (place_order). O caminho antigo é fechado em 20261126160000_lock_public_order_paths.sql,
-- depois que o site novo estiver publicado.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ADMINS: "estar logado" não basta mais; precisa estar na tabela admins
--    (e passar pelo 2FA quando ele estiver ativado para o usuário).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY; -- sem policies: só funções SECURITY DEFINER leem
REVOKE ALL ON public.admins FROM anon, authenticated;

-- Os usuários que existem hoje são os donos da loja (cadastro público já foi desligado).
-- Novo admin: INSERT INTO public.admins (user_id) SELECT id FROM auth.users WHERE email = '...';
INSERT INTO public.admins (user_id) SELECT id FROM auth.users ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (SELECT 1 FROM public.admins a WHERE a.user_id = auth.uid())
    AND (
      coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      -- sem 2FA cadastrado, senha basta; com 2FA verificado, o token precisa ser aal2
      OR NOT EXISTS (
        SELECT 1 FROM auth.mfa_factors f WHERE f.user_id = auth.uid() AND f.status = 'verified'
      )
    );
$$;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- Duplicatas antigas do storage (uma delas usava auth.role(), que qualquer logado passava)
DROP POLICY IF EXISTS "Auth Upload Access" ON storage.objects;
DROP POLICY IF EXISTS "Public Access" ON storage.objects;

-- Leitura dos resgates de cupom: só admin (antes era pública e expunha o hash do telefone)
DROP POLICY IF EXISTS "Permitir leitura de resgates anonimizados" ON public.coupon_redemptions;
CREATE POLICY "Permitir leitura de resgates pelo admin"
  ON public.coupon_redemptions FOR SELECT TO authenticated USING (true);

-- Toda policy restrita a "authenticated" passa a exigir is_admin()
DO $$
DECLARE
  r record;
  stmt text;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname, cmd, qual, with_check
    FROM pg_policies
    WHERE schemaname IN ('public', 'storage')
      AND roles = '{authenticated}'::name[]
      AND coalesce(qual, '') NOT LIKE '%is_admin()%'
      AND coalesce(with_check, '') NOT LIKE '%is_admin()%'
  LOOP
    stmt := format('ALTER POLICY %I ON %I.%I', r.policyname, r.schemaname, r.tablename);
    IF r.cmd IN ('SELECT', 'UPDATE', 'DELETE', 'ALL') THEN
      stmt := stmt || format(' USING ((%s) AND (SELECT public.is_admin()))', coalesce(r.qual, 'true'));
    END IF;
    IF r.cmd IN ('INSERT', 'UPDATE', 'ALL') THEN
      stmt := stmt || format(' WITH CHECK ((%s) AND (SELECT public.is_admin()))',
                             coalesce(r.with_check, r.qual, 'true'));
    END IF;
    EXECUTE stmt;
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 2. STORAGE: só imagens, até 5 MB
-- ----------------------------------------------------------------------------
UPDATE storage.buckets
SET allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'],
    file_size_limit = 5 * 1024 * 1024
WHERE id = 'product_images';

-- ----------------------------------------------------------------------------
-- 3. CUPOM: contagem por cliente continua disponível sem expor a tabela
-- ----------------------------------------------------------------------------
ALTER FUNCTION public.get_coupon_customer_uses(text, text) SECURITY DEFINER;

-- ----------------------------------------------------------------------------
-- 4. LGPD: consentimento de marketing, retenção e direitos do titular
-- ----------------------------------------------------------------------------
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS marketing_opt_in boolean NOT NULL DEFAULT false;

-- Dados pessoais de pedidos com mais de 12 meses são anonimizados (valores e itens ficam
-- para o caixa/contabilidade). Chamada a cada pedido novo: sem cron para manter.
CREATE OR REPLACE FUNCTION public.anonymize_old_orders()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  UPDATE public.orders
  SET customer_name = 'Cliente anonimizado', customer_phone = NULL, address = NULL,
      notes = NULL, raw_message = NULL, change_for = NULL, marketing_opt_in = false
  WHERE created_at < now() - interval '12 months'
    AND (customer_phone IS NOT NULL OR address IS NOT NULL OR customer_name <> 'Cliente anonimizado');
  DELETE FROM public.coupon_redemptions WHERE created_at < now() - interval '12 months';
$$;
REVOKE ALL ON FUNCTION public.anonymize_old_orders() FROM PUBLIC, anon, authenticated;

-- Pedido do titular (art. 18): exportar e apagar os dados de um telefone
CREATE OR REPLACE FUNCTION public.admin_export_customer(p_phone text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_norm text := public.normalize_br_phone(p_phone);
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Acesso negado.'; END IF;
  IF char_length(v_norm) < 10 THEN RAISE EXCEPTION 'Telefone inválido.'; END IF;
  RETURN coalesce((
    SELECT jsonb_agg(jsonb_build_object(
      'pedido', o.order_number, 'data', o.created_at, 'nome', o.customer_name,
      'telefone', o.customer_phone, 'endereco', o.address, 'bairro', o.neighborhood,
      'itens', o.items, 'total', o.total, 'pagamento', o.payment_method,
      'aceitou_marketing', o.marketing_opt_in, 'status', o.status
    ) ORDER BY o.created_at)
    FROM public.orders o
    WHERE public.normalize_br_phone(o.customer_phone) = v_norm
  ), '[]'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_anonymize_customer(p_phone text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_norm text := public.normalize_br_phone(p_phone);
  v_count integer;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Acesso negado.'; END IF;
  IF char_length(v_norm) < 10 THEN RAISE EXCEPTION 'Telefone inválido.'; END IF;
  UPDATE public.orders
  SET customer_name = 'Cliente anonimizado', customer_phone = NULL, address = NULL,
      notes = NULL, raw_message = NULL, change_for = NULL, marketing_opt_in = false
  WHERE public.normalize_br_phone(customer_phone) = v_norm;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  DELETE FROM public.coupon_redemptions WHERE phone_hash = public.hash_br_phone(p_phone);
  RETURN v_count;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_export_customer(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_anonymize_customer(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_export_customer(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_anonymize_customer(text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 5. PEDIDO PÚBLICO VALIDADO NO SERVIDOR
--    O banco recalcula preço, borda, adicionais, cupom, taxa e total; gera o id
--    (aleatório) e o número (sequência). O navegador não decide mais nada disso.
--    Espelha: src/routes/_public.pizza.*.tsx (preço), store-hours.ts (cupom),
--    pricing.ts (totais). Mude os dois lados juntos.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_rate_limits (
  ip_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_order_rate_limits ON public.order_rate_limits (ip_hash, created_at);
ALTER TABLE public.order_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.order_rate_limits FROM anon, authenticated;

-- Menor preço legítimo do sabor no tamanho, já com a promoção do dia
CREATE OR REPLACE FUNCTION public.product_floor_price(
  p public.products, p_size text, p_promos jsonb, p_dow integer
)
RETURNS numeric
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN x.promo IS NOT NULL
      AND (x.promo -> 'days') @> to_jsonb(p_dow)
      AND coalesce((x.promo ->> 'discountPercent')::numeric, 0) > 0
    THEN round(x.base * (1 - (x.promo ->> 'discountPercent')::numeric / 100), 2)
    ELSE x.base
  END
  FROM (
    SELECT coalesce(CASE p_size WHEN 'broto' THEN p.broto WHEN 'grande' THEN p.grande ELSE p.price END, 0) AS base,
           p_promos -> (p.id::text) AS promo
  ) x;
$$;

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
  -- 10 e não menos: operadoras de celular colocam muitos clientes atrás do mesmo IP.
  v_ip := btrim(split_part(coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1));
  IF v_ip <> '' THEN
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

  -- Itens: preço informado não pode ficar abaixo de sabor + borda + adicionais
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
      SELECT min(greatest(public.product_floor_price(p1, v_size, v_promos, v_dow),
                          public.product_floor_price(p2, v_size, v_promos, v_dow)))
        INTO v_floor
        FROM public.products p1
        JOIN public.products p2 ON v_slug = 'meia-' || p1.slug || '-' || p2.slug
        WHERE NOT (v_paused ? (p1.id::text)) AND NOT (v_paused ? (p2.id::text));
    ELSE
      SELECT public.product_floor_price(p, v_size, v_promos, v_dow)
        INTO v_floor
        FROM public.products p
        WHERE p.slug = v_slug AND NOT (v_paused ? (p.id::text))
        LIMIT 1;
    END IF;
    IF v_floor IS NULL THEN
      RAISE EXCEPTION 'O item "%" não está mais disponível. Remova-o do carrinho.', v_item ->> 'name';
    END IF;

    v_extra := 0;
    v_match := regexp_match(coalesce(v_item ->> 'name', ''), '\(([^()]+)\)\s*$');
    IF v_match IS NOT NULL THEN
      v_part := NULL;
      SELECT CASE WHEN v_size = 'broto' THEN cr.broto ELSE cr.grande END INTO v_part
        FROM public.crusts cr WHERE lower(btrim(cr.name)) = lower(btrim(v_match[1])) LIMIT 1;
      v_extra := v_extra + coalesce(v_part, 0);
    END IF;
    IF jsonb_typeof(v_item -> 'adicionais') = 'array' THEN
      FOR v_addon IN SELECT value FROM jsonb_array_elements(v_item -> 'adicionais') LOOP
        v_part := NULL;
        SELECT a.price INTO v_part FROM public.addons a
          WHERE lower(btrim(a.name)) = lower(btrim(coalesce(v_addon ->> 'name', ''))) LIMIT 1;
        IF v_part IS NULL THEN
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

  -- Taxa de entrega vem do bairro cadastrado
  IF v_delivery_type = 'delivery' THEN
    IF v_address IS NULL THEN RAISE EXCEPTION 'Informe o endereço de entrega.'; END IF;
    SELECT nb.fee INTO v_fee FROM public.delivery_neighborhoods nb
      WHERE lower(btrim(nb.name)) = lower(v_neighborhood) LIMIT 1;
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
REVOKE ALL ON FUNCTION public.place_order(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_order(jsonb) TO anon, authenticated;
REVOKE ALL ON FUNCTION public.product_floor_price(public.products, text, jsonb, integer) FROM PUBLIC, anon, authenticated;

NOTIFY pgrst, 'reload schema';
