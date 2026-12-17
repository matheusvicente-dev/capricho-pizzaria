-- ============================================================================
-- ESTRUTURA COMPLETA DO BANCO (baseline) — Capricho Pizzaria
-- Recria do zero um projeto Supabase novo (usado na mudança para São Paulo, sa-east-1).
-- As migrations em ../migrations são o histórico; este arquivo é o estado final de 26/11/2026.
-- ============================================================================

CREATE SEQUENCE IF NOT EXISTS public.orders_order_number_seq START WITH 1001;

CREATE TABLE public.addons (id uuid DEFAULT gen_random_uuid() NOT NULL, created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL, name text NOT NULL, price numeric, available boolean DEFAULT true NOT NULL);
CREATE TABLE public.admins (user_id uuid NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.categories (id uuid DEFAULT gen_random_uuid() NOT NULL, slug text NOT NULL, name text NOT NULL, "order" integer DEFAULT 0);
CREATE TABLE public.coupon_redemptions (id uuid DEFAULT gen_random_uuid() NOT NULL, coupon_code text NOT NULL, phone_hash text NOT NULL, order_id text, created_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.coupons (id uuid DEFAULT gen_random_uuid() NOT NULL, code text NOT NULL, description text DEFAULT ''::text NOT NULL, discount_type text NOT NULL, discount_value numeric NOT NULL, min_order_value numeric DEFAULT 0 NOT NULL, max_uses integer, uses_count integer DEFAULT 0 NOT NULL, expires_at timestamp with time zone, active boolean DEFAULT true NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL, max_uses_per_customer integer);
CREATE TABLE public.crusts (id uuid DEFAULT gen_random_uuid() NOT NULL, created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL, name text NOT NULL, broto numeric, grande numeric);
CREATE TABLE public.delivery_neighborhoods (id uuid DEFAULT gen_random_uuid() NOT NULL, name text NOT NULL, fee numeric DEFAULT 5.00 NOT NULL, active boolean DEFAULT true NOT NULL);
CREATE TABLE public.order_rate_limits (id bigint GENERATED ALWAYS AS IDENTITY NOT NULL, ip_hash text NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.order_tracking (id text NOT NULL, order_number integer NOT NULL, created_at timestamp with time zone NOT NULL, delivery_type text NOT NULL, delivery_fee numeric NOT NULL, subtotal numeric NOT NULL, discount numeric, coupon_code text, total numeric NOT NULL, payment_method text NOT NULL, items jsonb NOT NULL, status text NOT NULL, notes text, neighborhood text);
CREATE TABLE public.orders (id text NOT NULL, order_number integer DEFAULT nextval('public.orders_order_number_seq'::regclass) NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL, customer_name text, customer_phone text, delivery_type text DEFAULT 'delivery'::text NOT NULL, address text, neighborhood text, delivery_fee numeric(10,2) DEFAULT 0 NOT NULL, subtotal numeric(10,2) DEFAULT 0 NOT NULL, discount numeric(10,2) DEFAULT 0, coupon_code text, total numeric(10,2) DEFAULT 0 NOT NULL, payment_method text DEFAULT 'pix'::text NOT NULL, change_for text, items jsonb DEFAULT '[]'::jsonb NOT NULL, status text DEFAULT 'recebido'::text NOT NULL, notes text, raw_message text, marketing_opt_in boolean DEFAULT false NOT NULL, courier text, post_sale_sent_at timestamp with time zone);
CREATE TABLE public.products (id uuid DEFAULT gen_random_uuid() NOT NULL, created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL, category text NOT NULL, slug text NOT NULL, name text NOT NULL, description text, broto numeric, grande numeric, price numeric, image_url text, featured boolean DEFAULT false);
CREATE TABLE public.store_ops_admin (id integer DEFAULT 1 NOT NULL, couriers jsonb DEFAULT '[]'::jsonb NOT NULL, courier_rates jsonb DEFAULT '{}'::jsonb NOT NULL, marketing_settings jsonb DEFAULT '{}'::jsonb NOT NULL, updated_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.store_ops_public (id integer DEFAULT 1 NOT NULL, delivery_time_estimate text DEFAULT '35–50 min'::text NOT NULL, pickup_time_estimate text DEFAULT '20 min'::text NOT NULL, paused_product_ids jsonb DEFAULT '[]'::jsonb NOT NULL, day_promos jsonb DEFAULT '{}'::jsonb NOT NULL, updated_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.store_settings (id integer NOT NULL, is_open boolean DEFAULT true NOT NULL, whatsapp_number text DEFAULT '5511999999999'::text NOT NULL, delivery_fee numeric DEFAULT 5.00 NOT NULL, opening_hours text DEFAULT 'Terça a Domingo das 18h às 23:30h'::text NOT NULL, promo_banner_active boolean DEFAULT false, promo_banner_image_url text, promo_banner_link text, combo_active boolean DEFAULT false, combo_title text, combo_description text, combo_price numeric, combo_image_url text, promo_popup_active boolean DEFAULT false, promo_popup_title text DEFAULT 'Primeira Compra'::text, promo_popup_discount text DEFAULT '10% OFF'::text, promo_popup_code text DEFAULT 'CAPRICHO10'::text, promo_popup_description text DEFAULT 'no seu primeiro pedido pelo site e ganhe desconto exclusivo.'::text, auto_hours_enabled boolean DEFAULT false, open_time text DEFAULT '18:00'::text, close_time text DEFAULT '23:30'::text, closed_days integer[] DEFAULT ARRAY[1], site_media jsonb DEFAULT '{}'::jsonb NOT NULL);

ALTER TABLE public.addons ADD CONSTRAINT addons_pkey PRIMARY KEY (id);
ALTER TABLE public.admins ADD CONSTRAINT admins_pkey PRIMARY KEY (user_id);
ALTER TABLE public.categories ADD CONSTRAINT categories_slug_key UNIQUE (slug);
ALTER TABLE public.categories ADD CONSTRAINT categories_pkey PRIMARY KEY (id);
ALTER TABLE public.coupon_redemptions ADD CONSTRAINT coupon_redemptions_pkey PRIMARY KEY (id);
ALTER TABLE public.coupons ADD CONSTRAINT coupons_max_uses_per_customer_check CHECK (((max_uses_per_customer IS NULL) OR (max_uses_per_customer > 0)));
ALTER TABLE public.coupons ADD CONSTRAINT coupons_min_order_value_check CHECK ((min_order_value >= (0)::numeric));
ALTER TABLE public.coupons ADD CONSTRAINT coupons_pkey PRIMARY KEY (id);
ALTER TABLE public.coupons ADD CONSTRAINT coupons_uses_count_check CHECK ((uses_count >= 0));
ALTER TABLE public.coupons ADD CONSTRAINT coupons_discount_type_check CHECK ((discount_type = ANY (ARRAY['percent'::text, 'fixed'::text])));
ALTER TABLE public.coupons ADD CONSTRAINT coupons_code_key UNIQUE (code);
ALTER TABLE public.coupons ADD CONSTRAINT coupons_code_check CHECK (((code = upper(btrim(code))) AND (char_length(btrim(code)) >= 2)));
ALTER TABLE public.coupons ADD CONSTRAINT coupons_max_uses_check CHECK (((max_uses IS NULL) OR (max_uses > 0)));
ALTER TABLE public.coupons ADD CONSTRAINT coupons_discount_value_check CHECK ((discount_value > (0)::numeric));
ALTER TABLE public.crusts ADD CONSTRAINT crusts_pkey PRIMARY KEY (id);
ALTER TABLE public.delivery_neighborhoods ADD CONSTRAINT delivery_neighborhoods_pkey PRIMARY KEY (id);
ALTER TABLE public.order_rate_limits ADD CONSTRAINT order_rate_limits_pkey PRIMARY KEY (id);
ALTER TABLE public.order_tracking ADD CONSTRAINT order_tracking_pkey PRIMARY KEY (id);
ALTER TABLE public.orders ADD CONSTRAINT orders_pkey PRIMARY KEY (id);
ALTER TABLE public.orders ADD CONSTRAINT orders_courier_check CHECK (courier IS NULL OR char_length(courier) BETWEEN 1 AND 80);
ALTER TABLE public.products ADD CONSTRAINT products_slug_key UNIQUE (slug);
ALTER TABLE public.products ADD CONSTRAINT products_pkey PRIMARY KEY (id);
ALTER TABLE public.store_ops_admin ADD CONSTRAINT store_ops_admin_id_check CHECK ((id = 1));
ALTER TABLE public.store_ops_admin ADD CONSTRAINT store_ops_admin_pkey PRIMARY KEY (id);
ALTER TABLE public.store_ops_public ADD CONSTRAINT store_ops_public_id_check CHECK ((id = 1));
ALTER TABLE public.store_ops_public ADD CONSTRAINT store_ops_public_pkey PRIMARY KEY (id);
ALTER TABLE public.store_settings ADD CONSTRAINT store_settings_id_check CHECK ((id = 1));
ALTER TABLE public.store_settings ADD CONSTRAINT store_settings_pkey PRIMARY KEY (id);
ALTER TABLE public.admins ADD CONSTRAINT admins_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.coupon_redemptions ADD CONSTRAINT coupon_redemptions_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE CASCADE;
ALTER TABLE public.order_tracking ADD CONSTRAINT order_tracking_id_fkey FOREIGN KEY (id) REFERENCES public.orders(id) ON DELETE CASCADE;

CREATE INDEX idx_coupon_redemptions_code_phone ON public.coupon_redemptions USING btree (coupon_code, phone_hash);
CREATE UNIQUE INDEX idx_coupon_redemptions_order_unique ON public.coupon_redemptions USING btree (order_id) WHERE (order_id IS NOT NULL);
CREATE INDEX idx_order_rate_limits ON public.order_rate_limits USING btree (ip_hash, created_at);
CREATE INDEX idx_order_tracking_order_number ON public.order_tracking USING btree (order_number DESC);
CREATE INDEX idx_orders_status ON public.orders USING btree (status);
CREATE UNIQUE INDEX idx_orders_order_number ON public.orders USING btree (order_number DESC);
CREATE INDEX idx_orders_created_at ON public.orders USING btree (created_at DESC);

ALTER TABLE public.addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crusts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_neighborhoods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_ops_admin ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_ops_public ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- Permissões de tabela (as regras de acesso de verdade são as policies abaixo)
-- Visitante só lê; pedido/cupom/rastreio passam por place_order, find_coupon, get_order_tracking
GRANT SELECT ON public.addons, public.categories, public.coupon_redemptions,
  public.coupons, public.crusts, public.delivery_neighborhoods, public.order_tracking, public.orders,
  public.products, public.store_ops_public, public.store_settings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.addons, public.categories, public.coupon_redemptions,
  public.coupons, public.crusts, public.delivery_neighborhoods, public.order_tracking, public.orders,
  public.products, public.store_ops_public, public.store_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_ops_admin TO authenticated;
REVOKE ALL ON public.store_ops_admin FROM anon;
REVOKE ALL ON public.admins, public.order_rate_limits FROM anon, authenticated;
REVOKE ALL ON SEQUENCE public.orders_order_number_seq FROM anon, authenticated;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

-- ---------------------------------------------------------------------------- funções
CREATE OR REPLACE FUNCTION public.normalize_br_phone(p_phone text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_digits text;
BEGIN
  v_digits := ltrim(regexp_replace(COALESCE(p_phone, ''), '\D', '', 'g'), '0');
  IF char_length(v_digits) > 11 AND v_digits LIKE '55%' THEN
    v_digits := ltrim(substr(v_digits, 3), '0');
  END IF;
  RETURN v_digits;
END;
$$;

CREATE INDEX idx_orders_phone_norm ON public.orders USING btree (public.normalize_br_phone(customer_phone));

CREATE OR REPLACE FUNCTION public.hash_br_phone(p_phone text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_norm text;
BEGIN
  v_norm := public.normalize_br_phone(p_phone);
  IF char_length(v_norm) < 10 THEN
    RETURN '';
  END IF;
  RETURN encode(sha256(convert_to(v_norm, 'UTF8')), 'hex');
END;
$$;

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

CREATE OR REPLACE FUNCTION public.is_store_open_now(
  p_grace_minutes integer DEFAULT 0,
  p_now timestamptz DEFAULT now()
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  s public.store_settings%ROWTYPE;
  local_now timestamp := p_now AT TIME ZONE 'America/Sao_Paulo';
  v_override text;
  v_expired boolean;
  cur_m integer;
  open_m integer;
  close_m integer;
BEGIN
  SELECT * INTO s FROM public.store_settings WHERE id = 1;
  IF NOT FOUND THEN
    RETURN true; -- sem configuração o site também considera aberta
  END IF;

  -- Override manual vale só no dia em que foi feito
  v_override := s.site_media->>'manualOverride';
  v_expired := v_override IS NOT NULL
    AND (s.site_media->>'manualOverrideDate') IS DISTINCT FROM to_char(local_now, 'YYYY-MM-DD');
  IF v_expired THEN
    v_override := NULL;
  END IF;

  IF (s.is_open = false AND NOT v_expired) OR v_override = 'closed' THEN
    RETURN false;
  END IF;
  IF v_override = 'open' OR NOT coalesce(s.auto_hours_enabled, false) THEN
    RETURN true;
  END IF;

  IF extract(dow FROM local_now)::integer = ANY (coalesce(s.closed_days, ARRAY[1])) THEN
    RETURN false;
  END IF;

  cur_m := extract(hour FROM local_now)::integer * 60 + extract(minute FROM local_now)::integer;
  open_m := split_part(coalesce(nullif(s.open_time, ''), '18:00'), ':', 1)::integer * 60
          + coalesce(nullif(split_part(coalesce(nullif(s.open_time, ''), '18:00'), ':', 2), '')::integer, 0);
  close_m := split_part(coalesce(nullif(s.close_time, ''), '23:30'), ':', 1)::integer * 60
           + coalesce(nullif(split_part(coalesce(nullif(s.close_time, ''), '23:30'), ':', 2), '')::integer, 0);

  -- Tolerância só no fechamento: quem montou o carrinho às 23:29 não perde o pedido às 23:31
  IF close_m >= open_m THEN
    RETURN cur_m >= open_m AND cur_m <= close_m + p_grace_minutes;
  END IF;
  RETURN cur_m >= open_m OR cur_m <= close_m + p_grace_minutes; -- horário que passa da meia-noite
END;
$$;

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

CREATE OR REPLACE FUNCTION public.get_order_tracking(p_identifier text)
RETURNS TABLE (
  id text, order_number integer, created_at timestamptz, delivery_type text,
  delivery_fee numeric, subtotal numeric, discount numeric, coupon_code text, total numeric,
  payment_method text, items jsonb, status text, notes text, neighborhood text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT ot.id, ot.order_number, ot.created_at, ot.delivery_type, ot.delivery_fee, ot.subtotal,
         ot.discount, ot.coupon_code, ot.total, ot.payment_method, ot.items, ot.status, ot.notes,
         ot.neighborhood
  FROM public.order_tracking ot
  WHERE ot.id = btrim(coalesce(p_identifier, ''))
    AND ot.id LIKE 'ord\_%'
  LIMIT 1;
$$;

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

CREATE OR REPLACE FUNCTION public.increment_coupon_use_on_order()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_code text;
  v_hash text;
BEGIN
  IF NEW.coupon_code IS NOT NULL AND btrim(NEW.coupon_code) <> '' THEN
    v_code := upper(btrim(NEW.coupon_code));
    UPDATE public.coupons
    SET uses_count = uses_count + 1
    WHERE code = v_code
      AND active = true
      AND (max_uses IS NULL OR uses_count < max_uses)
      AND (expires_at IS NULL OR expires_at >= now());

    v_hash := public.hash_br_phone(NEW.customer_phone);
    IF v_hash <> '' THEN
      INSERT INTO public.coupon_redemptions (coupon_code, phone_hash, order_id)
      VALUES (v_code, v_hash, NEW.id)
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.reset_coupon_redemptions_on_zero()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.uses_count = 0 AND OLD.uses_count > 0 THEN
    DELETE FROM public.coupon_redemptions WHERE coupon_code = NEW.code;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_order_tracking()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.order_tracking (
    id, order_number, created_at, delivery_type, delivery_fee,
    subtotal, discount, coupon_code, total, payment_method,
    items, status, notes, neighborhood
  )
  VALUES (
    NEW.id, NEW.order_number, NEW.created_at, NEW.delivery_type, NEW.delivery_fee,
    NEW.subtotal, NEW.discount, NEW.coupon_code, NEW.total, NEW.payment_method,
    NEW.items, NEW.status, NEW.notes, NEW.neighborhood
  )
  ON CONFLICT (id) DO UPDATE SET
    order_number = EXCLUDED.order_number,
    created_at = EXCLUDED.created_at,
    delivery_type = EXCLUDED.delivery_type,
    delivery_fee = EXCLUDED.delivery_fee,
    subtotal = EXCLUDED.subtotal,
    discount = EXCLUDED.discount,
    coupon_code = EXCLUDED.coupon_code,
    total = EXCLUDED.total,
    payment_method = EXCLUDED.payment_method,
    items = EXCLUDED.items,
    status = EXCLUDED.status,
    notes = EXCLUDED.notes,
    neighborhood = EXCLUDED.neighborhood;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_orders_order_number_seq()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.order_number IS NOT NULL THEN
    PERFORM setval(
      'public.orders_order_number_seq',
      GREATEST(NEW.order_number, (SELECT last_value FROM public.orders_order_number_seq)),
      true
    );
  END IF;
  RETURN NEW;
END;
$$;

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
-- número do pedido: só admin, o robô (service_role) e o dono do banco recebem (tentativa barrada não gasta número)
ALTER TABLE public.orders ALTER COLUMN order_number SET DEFAULT public.next_order_number();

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

-- 4. Privilégio mínimo: anon não precisa chamar is_admin() nem ler a sequência

REVOKE ALL ON FUNCTION public.admin_anonymize_customer(text), public.admin_export_customer(text),
  public.anonymize_old_orders(), public.cleanup_coupon_redemption_on_cancel(),
  public.get_order_tracking(text), public.hash_br_phone(text), public.increment_coupon_use_on_order(),
  public.is_admin(), public.is_store_open_now(integer, timestamptz), public.normalize_br_phone(text),
  public.place_order(jsonb), public.product_floor_price(public.products, text, jsonb, integer),
  public.reset_coupon_redemptions_on_zero(), public.sync_order_tracking(),
  public.sync_orders_order_number_seq(), public.merge_site_media()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_anonymize_customer(text), public.admin_export_customer(text),
  public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_order_tracking(text), public.hash_br_phone(text),
  public.is_store_open_now(integer, timestamptz), public.normalize_br_phone(text),
  public.place_order(jsonb)
  TO anon, authenticated;

-- ---------------------------------------------------------------------------- gatilhos
CREATE TRIGGER trg_cleanup_coupon_redemption_on_cancel AFTER UPDATE OF status ON public.orders FOR EACH ROW EXECUTE FUNCTION public.cleanup_coupon_redemption_on_cancel();
CREATE TRIGGER trg_coupon_release_on_delete BEFORE DELETE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.cleanup_coupon_redemption_on_cancel();
CREATE TRIGGER trg_merge_site_media BEFORE UPDATE OF site_media ON public.store_settings FOR EACH ROW EXECUTE FUNCTION public.merge_site_media();
CREATE TRIGGER trg_increment_coupon_use_on_order AFTER INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION public.increment_coupon_use_on_order();
CREATE TRIGGER trg_reset_coupon_redemptions AFTER UPDATE OF uses_count ON public.coupons FOR EACH ROW EXECUTE FUNCTION public.reset_coupon_redemptions_on_zero();
CREATE TRIGGER trg_sync_order_tracking AFTER INSERT OR UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.sync_order_tracking();
CREATE TRIGGER trg_sync_orders_order_number_seq BEFORE INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION public.sync_orders_order_number_seq();

-- ---------------------------------------------------------------------------- regras de acesso (RLS)
CREATE POLICY "Public read addons" ON public.addons FOR SELECT TO public USING (true);
CREATE POLICY "Public read categories" ON public.categories FOR SELECT TO public USING (true);
CREATE POLICY "Public read crusts" ON public.crusts FOR SELECT TO public USING (true);
CREATE POLICY "Public read neighborhoods" ON public.delivery_neighborhoods FOR SELECT TO public USING (true);
CREATE POLICY "Public read products" ON public.products FOR SELECT TO public USING (true);
CREATE POLICY "Public read settings" ON public.store_settings FOR SELECT TO public USING (true);
CREATE POLICY "Permitir leitura publica de store_ops_public" ON public.store_ops_public FOR SELECT TO anon, authenticated USING (true);
-- Cupons: sem leitura pública; o site consulta só o código digitado via find_coupon().

CREATE POLICY "Admin insert addons" ON public.addons FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY "Admin update addons" ON public.addons FOR UPDATE TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY "Admin delete addons" ON public.addons FOR DELETE TO authenticated USING ((SELECT public.is_admin()));
CREATE POLICY "Admin insert categories" ON public.categories FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY "Admin update categories" ON public.categories FOR UPDATE TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY "Admin delete categories" ON public.categories FOR DELETE TO authenticated USING ((SELECT public.is_admin()));
CREATE POLICY "Admin insert crusts" ON public.crusts FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY "Admin update crusts" ON public.crusts FOR UPDATE TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY "Admin delete crusts" ON public.crusts FOR DELETE TO authenticated USING ((SELECT public.is_admin()));
CREATE POLICY "Admin insert neighborhoods" ON public.delivery_neighborhoods FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY "Admin update neighborhoods" ON public.delivery_neighborhoods FOR UPDATE TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY "Admin delete neighborhoods" ON public.delivery_neighborhoods FOR DELETE TO authenticated USING ((SELECT public.is_admin()));
CREATE POLICY "Admin insert products" ON public.products FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY "Admin update products" ON public.products FOR UPDATE TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY "Admin delete products" ON public.products FOR DELETE TO authenticated USING ((SELECT public.is_admin()));
CREATE POLICY "Admin insert settings" ON public.store_settings FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY "Admin update settings" ON public.store_settings FOR UPDATE TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY "Admin delete settings" ON public.store_settings FOR DELETE TO authenticated USING ((SELECT public.is_admin()));
CREATE POLICY "Permitir insercao autenticada de store_ops_public" ON public.store_ops_public FOR INSERT TO authenticated WITH CHECK (id = 1 AND (SELECT public.is_admin()));
CREATE POLICY "Permitir atualizacao autenticada de store_ops_public" ON public.store_ops_public FOR UPDATE TO authenticated USING ((SELECT public.is_admin())) WITH CHECK (id = 1 AND (SELECT public.is_admin()));
CREATE POLICY "Permitir acesso autenticado de store_ops_admin" ON public.store_ops_admin FOR ALL TO authenticated USING ((SELECT public.is_admin())) WITH CHECK (id = 1 AND (SELECT public.is_admin()));
CREATE POLICY "Permitir leitura completa de cupons pelo admin" ON public.coupons FOR SELECT TO authenticated USING ((SELECT public.is_admin()));
CREATE POLICY "Permitir insercao de cupons pelo admin" ON public.coupons FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY "Permitir atualizacao de cupons pelo admin" ON public.coupons FOR UPDATE TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY "Permitir exclusao de cupons pelo admin" ON public.coupons FOR DELETE TO authenticated USING ((SELECT public.is_admin()));
CREATE POLICY "Permitir leitura de resgates pelo admin" ON public.coupon_redemptions FOR SELECT TO authenticated USING ((SELECT public.is_admin()));
CREATE POLICY "Permitir exclusao de resgates pelo admin" ON public.coupon_redemptions FOR DELETE TO authenticated USING ((SELECT public.is_admin()));
CREATE POLICY "Permitir leitura de pedidos autenticados" ON public.orders FOR SELECT TO authenticated USING ((SELECT public.is_admin()));
CREATE POLICY "Permitir insercao de pedidos pelo admin" ON public.orders FOR INSERT TO authenticated WITH CHECK (total >= 0 AND subtotal >= 0 AND delivery_fee >= 0 AND (SELECT public.is_admin()));
CREATE POLICY "Permitir atualizacao de pedidos pelo admin" ON public.orders FOR UPDATE TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY "Permitir exclusao de pedidos pelo admin" ON public.orders FOR DELETE TO authenticated USING ((SELECT public.is_admin()));

-- ---------------------------------------------------------------------------- tempo real e fotos
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders, public.store_ops_admin, public.store_ops_public;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('product_images', 'product_images', true, 5242880,
        ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'])
ON CONFLICT (id) DO NOTHING;
CREATE POLICY "Public read product_images" ON storage.objects FOR SELECT TO public USING (bucket_id = 'product_images');
CREATE POLICY "Authenticated upload product_images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product_images' AND (SELECT public.is_admin()));
CREATE POLICY "Authenticated update product_images" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'product_images' AND (SELECT public.is_admin())) WITH CHECK (bucket_id = 'product_images' AND (SELECT public.is_admin()));
CREATE POLICY "Authenticated delete product_images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'product_images' AND (SELECT public.is_admin()));

CREATE OR REPLACE FUNCTION public.client_ip_hash()
RETURNS text
LANGUAGE plpgsql
STABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  h jsonb := coalesce(nullif(current_setting('request.headers', true), '')::jsonb, '{}'::jsonb);
  xff text[] := regexp_split_to_array(coalesce(h ->> 'x-forwarded-for', ''), '\s*,\s*');
  ip text := coalesce(nullif(btrim(h ->> 'cf-connecting-ip'), ''),
                      nullif(btrim(xff[array_length(xff, 1)]), ''));
BEGIN
  IF ip IS NULL THEN
    RETURN NULL;
  END IF;
  BEGIN
    IF family(ip::inet) = 6 THEN
      ip := host(network(set_masklen(ip::inet, 64))) || '/64';
    END IF;
  EXCEPTION WHEN OTHERS THEN
    NULL; -- valor que não é IP válido: usa o texto como veio
  END;
  RETURN encode(sha256(convert_to(ip, 'UTF8')), 'hex');
END;
$$;
REVOKE ALL ON FUNCTION public.client_ip_hash() FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.coupon_lookup_limits (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ip_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_coupon_lookup_limits ON public.coupon_lookup_limits (ip_hash, created_at);
ALTER TABLE public.coupon_lookup_limits ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_coupon_lookup_limits_created ON public.coupon_lookup_limits (created_at);
CREATE INDEX IF NOT EXISTS idx_order_rate_limits_created ON public.order_rate_limits (created_at);
REVOKE ALL ON public.coupon_lookup_limits FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.find_coupon(p_code text)
RETURNS TABLE (
  code text, discount_type text, discount_value numeric, min_order_value numeric,
  max_uses integer, uses_count integer, expires_at timestamptz, active boolean,
  max_uses_per_customer integer
)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
#variable_conflict use_column
DECLARE
  v_ip_hash text := public.client_ip_hash();
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_found boolean;
  v_popup boolean;
BEGIN
  IF v_ip_hash IS NOT NULL THEN
    -- uma consulta por vez por IP: sem isso, chamadas simultâneas passavam do limite
    PERFORM pg_advisory_xact_lock(hashtext('coupon_lookup:' || v_ip_hash));
    DELETE FROM public.coupon_lookup_limits WHERE created_at < now() - interval '1 day';
    IF (SELECT count(*) FROM public.coupon_lookup_limits l
        WHERE l.ip_hash = v_ip_hash AND l.created_at > now() - interval '10 minutes') >= 30 THEN
      RAISE EXCEPTION 'Muitas tentativas de cupom. Aguarde alguns minutos e tente de novo.';
    END IF;
  END IF;

  v_found := char_length(v_code) BETWEEN 2 AND 40
    AND EXISTS (SELECT 1 FROM public.coupons c WHERE c.code = v_code);
  SELECT coalesce(s.promo_popup_active, false)
         AND v_code = upper(btrim(coalesce(s.promo_popup_code, '')))
    INTO v_popup
    FROM public.store_settings s WHERE s.id = 1;

  -- só código desconhecido conta como tentativa (o popup público não conta)
  IF v_ip_hash IS NOT NULL AND NOT v_found AND NOT coalesce(v_popup, false) THEN
    INSERT INTO public.coupon_lookup_limits (ip_hash) VALUES (v_ip_hash);
  END IF;

  RETURN QUERY
  SELECT c.code, c.discount_type, c.discount_value, c.min_order_value, c.max_uses,
         -- não revela o volume de uso; só se esgotou (o site compara uses_count >= max_uses)
         CASE WHEN c.max_uses IS NOT NULL AND c.uses_count >= c.max_uses THEN c.max_uses ELSE 0 END,
         c.expires_at, c.active, c.max_uses_per_customer
  FROM public.coupons c
  WHERE v_found AND c.code = v_code
  LIMIT 1;
END;
$$;
REVOKE ALL ON FUNCTION public.find_coupon(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.find_coupon(text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
