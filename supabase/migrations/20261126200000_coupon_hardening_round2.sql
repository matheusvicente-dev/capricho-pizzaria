-- ============================================================================
-- CUPONS — rodada 2 da revisão cruzada (achados do Gemini confirmados pelo Claude)
-- Compatível com o site no ar. A mudança do place_order vem em 20261126210000 (depois do deploy).
--   1. client_ip_hash: IPv6 agrupado por /64 (trocar endereço dentro do bloco não multiplica a cota).
--   2. Índice em created_at para a limpeza das tabelas de limite.
--   3. find_coupon: trava por IP (sem corrida entre contar e gravar: 26 chamadas simultâneas
--      passavam 2 do limite), conta só códigos que NÃO existem (consultar cupom válido ou o código
--      público do popup não queima a cota — evita bloquear clientes atrás do mesmo IP), e não
--      revela uses_count (só se esgotou).
--   4. get_coupon_customer_uses fechada para visitante (dizia se um telefone usou um cupom, sem
--      limite). O place_order já aplica o limite por telefone.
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

CREATE INDEX IF NOT EXISTS idx_coupon_lookup_limits_created ON public.coupon_lookup_limits (created_at);
CREATE INDEX IF NOT EXISTS idx_order_rate_limits_created ON public.order_rate_limits (created_at);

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

REVOKE ALL ON FUNCTION public.get_coupon_customer_uses(text, text) FROM PUBLIC, anon, authenticated;

NOTIFY pgrst, 'reload schema';
