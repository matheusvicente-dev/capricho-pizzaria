-- ============================================================================
-- CUPONS: limite de tentativas em find_coupon (anti "adivinhar o código").
-- 30 consultas por IP a cada 10 minutos. O IP vem da mesma regra testada contra
-- falsificação em place_order (cf-connecting-ip; senão o ÚLTIMO valor do x-forwarded-for).
-- ============================================================================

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
  RETURN CASE WHEN ip IS NULL THEN NULL ELSE encode(sha256(convert_to(ip, 'UTF8')), 'hex') END;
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
REVOKE ALL ON public.coupon_lookup_limits FROM anon, authenticated;

DROP FUNCTION IF EXISTS public.find_coupon(text);
CREATE FUNCTION public.find_coupon(p_code text)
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
BEGIN
  IF v_ip_hash IS NOT NULL THEN
    DELETE FROM public.coupon_lookup_limits WHERE created_at < now() - interval '1 day';
    IF (SELECT count(*) FROM public.coupon_lookup_limits l
        WHERE l.ip_hash = v_ip_hash AND l.created_at > now() - interval '10 minutes') >= 30 THEN
      RAISE EXCEPTION 'Muitas tentativas de cupom. Aguarde alguns minutos e tente de novo.';
    END IF;
    INSERT INTO public.coupon_lookup_limits (ip_hash) VALUES (v_ip_hash);
  END IF;

  RETURN QUERY
  SELECT c.code, c.discount_type, c.discount_value, c.min_order_value, c.max_uses, c.uses_count,
         c.expires_at, c.active, c.max_uses_per_customer
  FROM public.coupons c
  WHERE char_length(btrim(coalesce(p_code, ''))) BETWEEN 2 AND 40
    AND c.code = upper(btrim(p_code))
  LIMIT 1;
END;
$$;
REVOKE ALL ON FUNCTION public.find_coupon(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.find_coupon(text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
