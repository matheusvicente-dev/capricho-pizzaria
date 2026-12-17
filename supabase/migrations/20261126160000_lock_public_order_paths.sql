-- ============================================================================
-- FECHA OS CAMINHOS ANTIGOS (aplicar DEPOIS do deploy do site que usa place_order)
-- ============================================================================

-- Cliente não grava mais direto na tabela: só via place_order(), que valida tudo.
DROP POLICY IF EXISTS "Permitir insercao publica de pedidos" ON public.orders;

-- Rastreio: nada de listar a tabela nem buscar pelo número sequencial (dava para ver
-- pedidos dos outros trocando 1001 por 1002). Só pelo código aleatório do link.
DROP POLICY IF EXISTS "Permitir leitura publica de rastreio" ON public.order_tracking;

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
REVOKE ALL ON FUNCTION public.get_order_tracking(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_order_tracking(text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
