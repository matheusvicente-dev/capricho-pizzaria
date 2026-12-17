-- ============================================================================
-- CUPONS POR CLIENTE (TELEFONE), LIMPEZA DE TEXTO WHATSAPP E ADVISORS SUPABASE
-- ============================================================================

-- 1. Atualizar texto padrao do pop-up em store_settings (remover mencao ao WhatsApp)
ALTER TABLE public.store_settings
  ALTER COLUMN promo_popup_description
  SET DEFAULT 'no seu primeiro pedido pelo site e ganhe desconto exclusivo.';

UPDATE public.store_settings
SET promo_popup_description = 'no seu primeiro pedido pelo site e ganhe desconto exclusivo.'
WHERE id = 1
  AND promo_popup_description ILIKE '%WhatsApp%';

-- 2. Limite de usos por cliente (telefone) em coupons + tabela anonimizada de resgates
ALTER TABLE public.coupons
  ADD COLUMN IF NOT EXISTS max_uses_per_customer integer NULL
  CHECK (max_uses_per_customer IS NULL OR max_uses_per_customer > 0);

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
  v_digits := regexp_replace(COALESCE(p_phone, ''), '\D', '', 'g');
  IF char_length(v_digits) > 11 AND v_digits LIKE '55%' THEN
    v_digits := substr(v_digits, 3);
  END IF;
  RETURN v_digits;
END;
$$;

REVOKE ALL ON FUNCTION public.normalize_br_phone(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.normalize_br_phone(text) TO anon, authenticated;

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

REVOKE ALL ON FUNCTION public.hash_br_phone(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.hash_br_phone(text) TO anon, authenticated;

CREATE TABLE IF NOT EXISTS public.coupon_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_code text NOT NULL,
  phone_hash text NOT NULL,
  order_id text NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_code_phone
  ON public.coupon_redemptions (coupon_code, phone_hash);

CREATE UNIQUE INDEX IF NOT EXISTS idx_coupon_redemptions_order_unique
  ON public.coupon_redemptions (order_id)
  WHERE order_id IS NOT NULL;

ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.coupon_redemptions TO anon, authenticated;
GRANT DELETE ON public.coupon_redemptions TO authenticated;

DROP POLICY IF EXISTS "Permitir leitura de resgates anonimizados" ON public.coupon_redemptions;
CREATE POLICY "Permitir leitura de resgates anonimizados"
  ON public.coupon_redemptions
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Permitir exclusao de resgates pelo admin" ON public.coupon_redemptions;
CREATE POLICY "Permitir exclusao de resgates pelo admin"
  ON public.coupon_redemptions
  FOR DELETE
  TO authenticated
  USING (true);

-- Backfill a partir de pedidos validos existentes
INSERT INTO public.coupon_redemptions (coupon_code, phone_hash, order_id)
SELECT
  upper(btrim(o.coupon_code)),
  public.hash_br_phone(o.customer_phone),
  o.id
FROM public.orders o
WHERE o.status <> 'cancelado'
  AND o.coupon_code IS NOT NULL
  AND btrim(o.coupon_code) <> ''
  AND char_length(public.normalize_br_phone(o.customer_phone)) >= 10
ON CONFLICT DO NOTHING;

-- Atualiza trigger de novo pedido para incrementar uso e registrar resgate por telefone (hash)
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

REVOKE ALL ON FUNCTION public.increment_coupon_use_on_order() FROM PUBLIC, anon, authenticated;

-- Remove resgate se o pedido for cancelado
CREATE OR REPLACE FUNCTION public.cleanup_coupon_redemption_on_cancel()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.status = 'cancelado' AND OLD.status IS DISTINCT FROM 'cancelado' THEN
    DELETE FROM public.coupon_redemptions WHERE order_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.cleanup_coupon_redemption_on_cancel() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_cleanup_coupon_redemption_on_cancel ON public.orders;
CREATE TRIGGER trg_cleanup_coupon_redemption_on_cancel
  AFTER UPDATE OF status ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.cleanup_coupon_redemption_on_cancel();

-- Limpa resgates quando admin zera uses_count do cupom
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

REVOKE ALL ON FUNCTION public.reset_coupon_redemptions_on_zero() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_reset_coupon_redemptions ON public.coupons;
CREATE TRIGGER trg_reset_coupon_redemptions
  AFTER UPDATE OF uses_count ON public.coupons
  FOR EACH ROW
  EXECUTE FUNCTION public.reset_coupon_redemptions_on_zero();

-- RPC SECURITY INVOKER para consultar quantidade de usos por telefone (sem expor dados pessoais)
CREATE OR REPLACE FUNCTION public.get_coupon_customer_uses(p_code text, p_phone text)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_code text;
  v_hash text;
  v_count integer;
BEGIN
  v_code := upper(btrim(COALESCE(p_code, '')));
  v_hash := public.hash_br_phone(p_phone);
  IF v_code = '' OR v_hash = '' THEN
    RETURN 0;
  END IF;

  SELECT count(*)::integer INTO v_count
  FROM public.coupon_redemptions
  WHERE coupon_code = v_code
    AND phone_hash = v_hash;

  RETURN COALESCE(v_count, 0);
END;
$$;

REVOKE ALL ON FUNCTION public.get_coupon_customer_uses(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_coupon_customer_uses(text, text) TO anon, authenticated;

-- 3. Tabela order_tracking sem PII + get_order_tracking como SECURITY INVOKER (Advisor 0028/0029)
CREATE TABLE IF NOT EXISTS public.order_tracking (
  id text PRIMARY KEY REFERENCES public.orders(id) ON DELETE CASCADE,
  order_number integer NOT NULL,
  created_at timestamptz NOT NULL,
  delivery_type text NOT NULL,
  delivery_fee numeric NOT NULL,
  subtotal numeric NOT NULL,
  discount numeric,
  coupon_code text,
  total numeric NOT NULL,
  payment_method text NOT NULL,
  items jsonb NOT NULL,
  status text NOT NULL,
  notes text,
  neighborhood text
);

CREATE INDEX IF NOT EXISTS idx_order_tracking_order_number
  ON public.order_tracking (order_number DESC);

ALTER TABLE public.order_tracking ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.order_tracking TO anon, authenticated;

DROP POLICY IF EXISTS "Permitir leitura publica de rastreio" ON public.order_tracking;
CREATE POLICY "Permitir leitura publica de rastreio"
  ON public.order_tracking
  FOR SELECT
  TO anon, authenticated
  USING (true);

INSERT INTO public.order_tracking (
  id, order_number, created_at, delivery_type, delivery_fee,
  subtotal, discount, coupon_code, total, payment_method,
  items, status, notes, neighborhood
)
SELECT
  o.id, o.order_number, o.created_at, o.delivery_type, o.delivery_fee,
  o.subtotal, o.discount, o.coupon_code, o.total, o.payment_method,
  o.items, o.status, o.notes, o.neighborhood
FROM public.orders o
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

REVOKE ALL ON FUNCTION public.sync_order_tracking() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_sync_order_tracking ON public.orders;
CREATE TRIGGER trg_sync_order_tracking
  AFTER INSERT OR UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_order_tracking();

CREATE OR REPLACE FUNCTION public.get_order_tracking(p_identifier text)
RETURNS TABLE (
  id text,
  order_number integer,
  created_at timestamptz,
  delivery_type text,
  delivery_fee numeric,
  subtotal numeric,
  discount numeric,
  coupon_code text,
  total numeric,
  payment_method text,
  items jsonb,
  status text,
  notes text,
  neighborhood text
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean text;
  v_num integer;
BEGIN
  v_clean := btrim(regexp_replace(COALESCE(p_identifier, ''), '^#+', ''));
  IF v_clean = '' THEN
    RETURN;
  END IF;

  IF v_clean ~ '^\d{1,9}$' THEN
    v_num := v_clean::integer;
    RETURN QUERY
    SELECT
      ot.id,
      ot.order_number,
      ot.created_at,
      ot.delivery_type,
      ot.delivery_fee,
      ot.subtotal,
      ot.discount,
      ot.coupon_code,
      ot.total,
      ot.payment_method,
      ot.items,
      ot.status,
      ot.notes,
      ot.neighborhood
    FROM public.order_tracking ot
    WHERE ot.id = v_clean OR ot.order_number = v_num
    ORDER BY ot.created_at DESC
    LIMIT 1;
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    ot.id,
    ot.order_number,
    ot.created_at,
    ot.delivery_type,
    ot.delivery_fee,
    ot.subtotal,
    ot.discount,
    ot.coupon_code,
    ot.total,
    ot.payment_method,
    ot.items,
    ot.status,
    ot.notes,
    ot.neighborhood
  FROM public.order_tracking ot
  WHERE ot.id = v_clean
  ORDER BY ot.created_at DESC
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.get_order_tracking(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_order_tracking(text) TO anon, authenticated;

-- 4. Remover multiple_permissive_policies em SELECT nas 6 tabelas do catalogo/configuracoes
DROP POLICY IF EXISTS "Admin manage addons" ON public.addons;
DROP POLICY IF EXISTS "Admin insert addons" ON public.addons;
DROP POLICY IF EXISTS "Admin update addons" ON public.addons;
DROP POLICY IF EXISTS "Admin delete addons" ON public.addons;
CREATE POLICY "Admin insert addons" ON public.addons FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Admin update addons" ON public.addons FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin delete addons" ON public.addons FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS "Admin manage categories" ON public.categories;
DROP POLICY IF EXISTS "Admin insert categories" ON public.categories;
DROP POLICY IF EXISTS "Admin update categories" ON public.categories;
DROP POLICY IF EXISTS "Admin delete categories" ON public.categories;
CREATE POLICY "Admin insert categories" ON public.categories FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Admin update categories" ON public.categories FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin delete categories" ON public.categories FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS "Admin manage crusts" ON public.crusts;
DROP POLICY IF EXISTS "Admin insert crusts" ON public.crusts;
DROP POLICY IF EXISTS "Admin update crusts" ON public.crusts;
DROP POLICY IF EXISTS "Admin delete crusts" ON public.crusts;
CREATE POLICY "Admin insert crusts" ON public.crusts FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Admin update crusts" ON public.crusts FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin delete crusts" ON public.crusts FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS "Admin manage neighborhoods" ON public.delivery_neighborhoods;
DROP POLICY IF EXISTS "Admin insert neighborhoods" ON public.delivery_neighborhoods;
DROP POLICY IF EXISTS "Admin update neighborhoods" ON public.delivery_neighborhoods;
DROP POLICY IF EXISTS "Admin delete neighborhoods" ON public.delivery_neighborhoods;
CREATE POLICY "Admin insert neighborhoods" ON public.delivery_neighborhoods FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Admin update neighborhoods" ON public.delivery_neighborhoods FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin delete neighborhoods" ON public.delivery_neighborhoods FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS "Admin manage products" ON public.products;
DROP POLICY IF EXISTS "Admin insert products" ON public.products;
DROP POLICY IF EXISTS "Admin update products" ON public.products;
DROP POLICY IF EXISTS "Admin delete products" ON public.products;
CREATE POLICY "Admin insert products" ON public.products FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Admin update products" ON public.products FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin delete products" ON public.products FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS "Admin manage settings" ON public.store_settings;
DROP POLICY IF EXISTS "Admin insert settings" ON public.store_settings;
DROP POLICY IF EXISTS "Admin update settings" ON public.store_settings;
DROP POLICY IF EXISTS "Admin delete settings" ON public.store_settings;
CREATE POLICY "Admin insert settings" ON public.store_settings FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Admin update settings" ON public.store_settings FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin delete settings" ON public.store_settings FOR DELETE TO authenticated USING (true);

NOTIFY pgrst, 'reload schema';
