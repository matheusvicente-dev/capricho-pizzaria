-- ============================================================================
-- CUPONS: visitante não lista mais a tabela; só consulta o código que digitou.
-- Antes, a policy "leitura publica de cupons ativos" deixava qualquer um listar todos os
-- cupons (inclusive privados, como o de recuperação enviado só a clientes inativos).
-- ============================================================================

DROP POLICY IF EXISTS "Permitir leitura publica de cupons ativos" ON public.coupons;

-- Devolve o cupom só se o código bater exatamente (o código já é guardado em maiúsculas).
-- Inclui inativos/expirados para o site mostrar a mensagem certa; a validação final é do place_order.
CREATE OR REPLACE FUNCTION public.find_coupon(p_code text)
RETURNS TABLE (
  code text, discount_type text, discount_value numeric, min_order_value numeric,
  max_uses integer, uses_count integer, expires_at timestamptz, active boolean,
  max_uses_per_customer integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT c.code, c.discount_type, c.discount_value, c.min_order_value, c.max_uses, c.uses_count,
         c.expires_at, c.active, c.max_uses_per_customer
  FROM public.coupons c
  WHERE char_length(btrim(coalesce(p_code, ''))) BETWEEN 2 AND 40
    AND c.code = upper(btrim(p_code))
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.find_coupon(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.find_coupon(text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
