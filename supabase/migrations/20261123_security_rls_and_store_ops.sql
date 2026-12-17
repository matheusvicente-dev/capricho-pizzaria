-- ============================================================================
-- MIGRAÇÃO DE SEGURANÇA (RLS + RPCs) E TABELAS DE OPERAÇÃO DA LOJA
-- ============================================================================

-- 1. Endurecer RLS em public.orders (PII de clientes protegido para autenticados)
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Permitir insercao publica de pedidos" ON public.orders;
CREATE POLICY "Permitir insercao publica de pedidos"
  ON public.orders
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (total >= 0 AND subtotal >= 0 AND delivery_fee >= 0);

DROP POLICY IF EXISTS "Permitir leitura de pedidos" ON public.orders;
DROP POLICY IF EXISTS "Permitir leitura de pedidos autenticados" ON public.orders;
CREATE POLICY "Permitir leitura de pedidos autenticados"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Permitir atualizacao de pedidos pelo admin" ON public.orders;
CREATE POLICY "Permitir atualizacao de pedidos pelo admin"
  ON public.orders
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir exclusao de pedidos pelo admin" ON public.orders;
CREATE POLICY "Permitir exclusao de pedidos pelo admin"
  ON public.orders
  FOR DELETE
  TO authenticated
  USING (true);

-- 2. RPC SECURITY DEFINER para rastreio público seguro (sem expor customer_phone ou address)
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
SECURITY DEFINER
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
      o.id,
      o.order_number,
      o.created_at,
      o.delivery_type,
      o.delivery_fee,
      o.subtotal,
      o.discount,
      o.coupon_code,
      o.total,
      o.payment_method,
      o.items,
      o.status,
      o.notes,
      o.neighborhood
    FROM public.orders o
    WHERE o.id = v_clean OR o.order_number = v_num
    ORDER BY o.created_at DESC
    LIMIT 1;
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    o.id,
    o.order_number,
    o.created_at,
    o.delivery_type,
    o.delivery_fee,
    o.subtotal,
    o.discount,
    o.coupon_code,
    o.total,
    o.payment_method,
    o.items,
    o.status,
    o.notes,
    o.neighborhood
  FROM public.orders o
  WHERE o.id = v_clean
  ORDER BY o.created_at DESC
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.get_order_tracking(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_order_tracking(text) TO anon, authenticated;

-- 3. RPC SECURITY DEFINER para obter o próximo número sequencial de pedido
CREATE OR REPLACE FUNCTION public.get_next_order_number()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(MAX(order_number), 1000) + 1
  FROM public.orders;
$$;

REVOKE ALL ON FUNCTION public.get_next_order_number() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_next_order_number() TO anon, authenticated;

-- 4. Tabela singleton pública de operação da loja (tempos, produtos pausados e promoções do dia)
CREATE TABLE IF NOT EXISTS public.store_ops_public (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  delivery_time_estimate text NOT NULL DEFAULT '35–50 min',
  pickup_time_estimate text NOT NULL DEFAULT '20 min',
  paused_product_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  day_promos jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.store_ops_public ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.store_ops_public TO anon, authenticated;
GRANT INSERT, UPDATE ON public.store_ops_public TO authenticated;

DROP POLICY IF EXISTS "Permitir leitura publica de store_ops_public" ON public.store_ops_public;
CREATE POLICY "Permitir leitura publica de store_ops_public"
  ON public.store_ops_public
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Permitir insercao autenticada de store_ops_public" ON public.store_ops_public;
CREATE POLICY "Permitir insercao autenticada de store_ops_public"
  ON public.store_ops_public
  FOR INSERT
  TO authenticated
  WITH CHECK (id = 1);

DROP POLICY IF EXISTS "Permitir atualizacao autenticada de store_ops_public" ON public.store_ops_public;
CREATE POLICY "Permitir atualizacao autenticada de store_ops_public"
  ON public.store_ops_public
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (id = 1);

-- 5. Tabela singleton administrativa de operação da loja (motoboys, taxas, marketing e pós-venda)
CREATE TABLE IF NOT EXISTS public.store_ops_admin (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  couriers jsonb NOT NULL DEFAULT '[]'::jsonb,
  order_couriers jsonb NOT NULL DEFAULT '{}'::jsonb,
  courier_rates jsonb NOT NULL DEFAULT '{}'::jsonb,
  marketing_settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  sent_post_sale_orders jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.store_ops_admin ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.store_ops_admin FROM anon;
GRANT ALL ON public.store_ops_admin TO authenticated;

DROP POLICY IF EXISTS "Permitir acesso autenticado de store_ops_admin" ON public.store_ops_admin;
CREATE POLICY "Permitir acesso autenticado de store_ops_admin"
  ON public.store_ops_admin
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (id = 1);

-- 6. Ativar Supabase Realtime de forma idempotente nas tabelas de operação da loja
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'store_ops_public'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.store_ops_public;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'store_ops_admin'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.store_ops_admin;
  END IF;
END $$;
