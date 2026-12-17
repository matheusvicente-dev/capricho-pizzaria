-- ============================================================================
-- BLOQUEAR PEDIDOS PUBLICOS COM A LOJA FECHADA
-- Espelha checkStoreAvailability() de src/lib/store/store-hours.ts — mude os dois juntos.
-- ============================================================================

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

REVOKE ALL ON FUNCTION public.is_store_open_now(integer, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_store_open_now(integer, timestamptz) TO anon, authenticated;

-- Cliente (anon) só insere com a loja aberta; admin (authenticated) lança pedido manual a qualquer hora.
DROP POLICY IF EXISTS "Permitir insercao publica de pedidos" ON public.orders;
DROP POLICY IF EXISTS "Permitir insercao de pedidos pelo admin" ON public.orders;

CREATE POLICY "Permitir insercao publica de pedidos"
  ON public.orders
  FOR INSERT
  TO anon
  WITH CHECK (
    total >= 0 AND subtotal >= 0 AND delivery_fee >= 0
    AND public.is_store_open_now(10)
  );

CREATE POLICY "Permitir insercao de pedidos pelo admin"
  ON public.orders
  FOR INSERT
  TO authenticated
  WITH CHECK (total >= 0 AND subtotal >= 0 AND delivery_fee >= 0);

NOTIFY pgrst, 'reload schema';
