-- ============================================================================
-- SEGURANCA SUPABASE (ADVISOR), MULTIPLOS CUPONS E SEQUENCIA DE PEDIDOS
-- ============================================================================

-- 1. Revogar EXECUTE publico de rls_auto_enable()
REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;

-- 2. Substituir SECURITY DEFINER em get_next_order_number() por sequence + trigger
CREATE SEQUENCE IF NOT EXISTS public.orders_order_number_seq START WITH 1001;

SELECT setval(
  'public.orders_order_number_seq',
  GREATEST(COALESCE((SELECT MAX(order_number) FROM public.orders), 1000), 1000),
  true
);

GRANT USAGE, SELECT ON SEQUENCE public.orders_order_number_seq TO anon, authenticated;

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

REVOKE ALL ON FUNCTION public.sync_orders_order_number_seq() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_sync_orders_order_number_seq ON public.orders;
CREATE TRIGGER trg_sync_orders_order_number_seq
  BEFORE INSERT ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_orders_order_number_seq();

CREATE OR REPLACE FUNCTION public.get_next_order_number()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN is_called THEN (last_value + 1)::integer
    ELSE last_value::integer
  END
  FROM public.orders_order_number_seq;
$$;

REVOKE ALL ON FUNCTION public.get_next_order_number() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_next_order_number() TO anon, authenticated;

-- 3. Tabela de multiplos cupons de desconto
CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code = upper(btrim(code)) AND char_length(btrim(code)) >= 2),
  description text NOT NULL DEFAULT '',
  discount_type text NOT NULL CHECK (discount_type IN ('percent', 'fixed')),
  discount_value numeric NOT NULL CHECK (discount_value > 0),
  min_order_value numeric NOT NULL DEFAULT 0 CHECK (min_order_value >= 0),
  max_uses integer NULL CHECK (max_uses IS NULL OR max_uses > 0),
  uses_count integer NOT NULL DEFAULT 0 CHECK (uses_count >= 0),
  expires_at timestamptz NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.coupons TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.coupons TO authenticated;

DROP POLICY IF EXISTS "Permitir leitura publica de cupons ativos" ON public.coupons;
CREATE POLICY "Permitir leitura publica de cupons ativos"
  ON public.coupons
  FOR SELECT
  TO anon
  USING (active = true);

DROP POLICY IF EXISTS "Permitir leitura completa de cupons pelo admin" ON public.coupons;
CREATE POLICY "Permitir leitura completa de cupons pelo admin"
  ON public.coupons
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Permitir insercao de cupons pelo admin" ON public.coupons;
CREATE POLICY "Permitir insercao de cupons pelo admin"
  ON public.coupons
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir atualizacao de cupons pelo admin" ON public.coupons;
CREATE POLICY "Permitir atualizacao de cupons pelo admin"
  ON public.coupons
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir exclusao de cupons pelo admin" ON public.coupons;
CREATE POLICY "Permitir exclusao de cupons pelo admin"
  ON public.coupons
  FOR DELETE
  TO authenticated
  USING (true);

-- Incrementa uso do cupom ao registrar um novo pedido
CREATE OR REPLACE FUNCTION public.increment_coupon_use_on_order()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.coupon_code IS NOT NULL AND btrim(NEW.coupon_code) <> '' THEN
    UPDATE public.coupons
    SET uses_count = uses_count + 1
    WHERE code = upper(btrim(NEW.coupon_code))
      AND active = true
      AND (max_uses IS NULL OR uses_count < max_uses)
      AND (expires_at IS NULL OR expires_at >= now());
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_coupon_use_on_order() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_increment_coupon_use_on_order ON public.orders;
CREATE TRIGGER trg_increment_coupon_use_on_order
  AFTER INSERT ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.increment_coupon_use_on_order();

-- Seeds idempotentes dos cupons iniciais
INSERT INTO public.coupons (code, description, discount_type, discount_value, active)
VALUES
  ('CAPRICHO10', 'Desconto de boas-vindas', 'percent', 10, true),
  ('VOLTA10', 'Cupom de retorno', 'percent', 10, true)
ON CONFLICT (code) DO NOTHING;

UPDATE public.store_settings SET auto_hours_enabled = true WHERE id = 1;

NOTIFY pgrst, 'reload schema';
