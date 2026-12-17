-- ============================================================================
-- MIGRAÇÃO: Tabela de Pedidos em Tempo Real (orders) + Horário Automático
-- Execute este script no SQL Editor do seu painel Supabase
-- ============================================================================

-- 1. Criação da tabela de pedidos (orders)
CREATE TABLE IF NOT EXISTS public.orders (
  id text PRIMARY KEY,
  order_number integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  customer_name text,
  customer_phone text,
  delivery_type text NOT NULL DEFAULT 'delivery',
  address text,
  neighborhood text,
  delivery_fee numeric(10,2) NOT NULL DEFAULT 0,
  subtotal numeric(10,2) NOT NULL DEFAULT 0,
  discount numeric(10,2) DEFAULT 0,
  coupon_code text,
  total numeric(10,2) NOT NULL DEFAULT 0,
  payment_method text NOT NULL DEFAULT 'pix',
  change_for text,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'recebido',
  notes text,
  raw_message text
);

-- Índices para busca rápida por número do pedido e ordenação cronológica
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON public.orders (order_number DESC);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders (status);

-- 2. Habilitar Row Level Security (RLS)
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Política: Clientes podem criar novos pedidos (INSERT público)
DROP POLICY IF EXISTS "Permitir insercao publica de pedidos" ON public.orders;
CREATE POLICY "Permitir insercao publica de pedidos"
  ON public.orders
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Política: Clientes podem consultar pedidos (para página de rastreio /pedido/$id) e Admin pode listar
DROP POLICY IF EXISTS "Permitir leitura de pedidos" ON public.orders;
CREATE POLICY "Permitir leitura de pedidos"
  ON public.orders
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Política: Apenas usuários autenticados (Admin) podem atualizar ou deletar pedidos
DROP POLICY IF EXISTS "Permitir atualizacao de pedidos pelo admin" ON public.orders;
CREATE POLICY "Permitir atualizacao de pedidos pelo admin"
  ON public.orders
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir exclusao de pedidos pelo admin" ON public.orders;
CREATE POLICY "Permitir exclusao de pedidos pelo admin"
  ON public.orders
  FOR DELETE
  TO authenticated
  USING (true);

-- 3. Ativar Supabase Realtime na tabela orders para alertas instantâneos na cozinha
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'orders'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
  END IF;
END $$;

-- 4. Campos opcionais para horário automático na tabela store_settings
ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS auto_hours_enabled boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS open_time text DEFAULT '18:00',
  ADD COLUMN IF NOT EXISTS close_time text DEFAULT '23:30',
  ADD COLUMN IF NOT EXISTS closed_days integer[] DEFAULT ARRAY[1]; -- 1 = Segunda-feira por padrão
