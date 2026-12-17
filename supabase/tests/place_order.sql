-- ============================================================================
-- Testes de verdade das regras de pedido no banco (place_order, cupons, número do pedido).
-- Rodar no banco de TREINO antes de aplicar qualquer migration que mexa
-- em pedido, preço ou cupom. Executa como visitante (anon), como um atacante faria.
--
-- Tudo roda dentro de um único bloco que termina com RAISE EXCEPTION: o banco desfaz tudo.
--   Resultado esperado: ERRO "TODOS OS TESTES PASSARAM (N)".
--   Qualquer outro erro = teste que falhou (a mensagem diz qual).
-- A sequência de números de pedido não volta sozinha com o desfazer; o bloco a restaura.
-- ============================================================================
DO $teste$
DECLARE
  v_seq_last bigint;
  v_seq_called boolean;
  v_slug text;
  v_broto numeric;
  v_grande numeric;
  v_pid text;
  v_slug2 text;
  v_grande2 numeric;
  v_bairro text;
  v_taxa numeric;
  v_borda text;
  v_borda_grande numeric;
  v_adicional text;
  v_adicional_preco numeric;
  v_base jsonb;
  v_item jsonb;
  v_r record;
  v_n integer := 0;
  v_count integer;
  v_order_id text;
  v_tel_novo text := '(12) 98888-7' || lpad((floor(random() * 1000))::int::text, 3, '0');

BEGIN
  SELECT last_value, is_called INTO v_seq_last, v_seq_called FROM public.orders_order_number_seq;

  -- ---------------------------------------------------------------- preparação (como dono)
  UPDATE public.store_settings
     SET is_open = true, auto_hours_enabled = false, promo_popup_active = true,
         promo_popup_code = 'POPTESTE', promo_popup_discount = '10% OFF',
         site_media = jsonb_build_object('manualOverride', null, 'couponsEnabled', true)
   WHERE id = 1;
  UPDATE public.store_ops_public SET paused_product_ids = '[]'::jsonb, day_promos = '{}'::jsonb WHERE id = 1;

  SELECT p.slug, p.broto, p.grande, p.id::text INTO v_slug, v_broto, v_grande, v_pid
    FROM public.products p WHERE p.grande > 0 AND p.broto > 0 ORDER BY p.slug LIMIT 1;
  SELECT p.slug, p.grande INTO v_slug2, v_grande2
    FROM public.products p WHERE p.grande > 0 AND p.broto > 0 AND p.slug <> v_slug ORDER BY p.slug LIMIT 1;
  IF v_slug IS NULL OR v_slug2 IS NULL THEN RAISE EXCEPTION 'cardápio sem 2 pizzas com preço'; END IF;
  SELECT name, fee INTO v_bairro, v_taxa FROM public.delivery_neighborhoods WHERE active ORDER BY name LIMIT 1;
  SELECT name, grande INTO v_borda, v_borda_grande FROM public.crusts WHERE grande > 0 ORDER BY name LIMIT 1;
  SELECT name, price INTO v_adicional, v_adicional_preco FROM public.addons WHERE available AND price > 0 ORDER BY name LIMIT 1;

  INSERT INTO public.coupons (code, discount_type, discount_value, max_uses_per_customer)
    VALUES ('TESTE1PORTEL', 'percent', 10, 1);
  INSERT INTO public.coupons (code, discount_type, discount_value, max_uses)
    VALUES ('TESTE1USO', 'fixed', 5, 1);

  -- ---------------------------------------------------------------- como visitante
  PERFORM set_config('request.headers', '{"cf-connecting-ip":"203.0.113.77"}', true);
  SET LOCAL ROLE anon;

  v_item := jsonb_build_object('slug', v_slug, 'name', 'Teste', 'size', 'grande', 'qty', 1, 'price', v_grande);
  v_base := jsonb_build_object('customer_name', 'Teste', 'customer_phone', '(12) 97777-0001',
    'delivery_type', 'pickup', 'payment_method', 'pix', 'items', jsonb_build_array(v_item),
    'subtotal', v_grande, 'total', v_grande, 'discount', 0);

  -- 1. pedido legítimo é aceito e o número vem da sequência
  SELECT * INTO v_r FROM public.place_order(v_base);
  IF v_r.id IS NULL OR v_r.id NOT LIKE 'ord\_%' OR v_r.order_number IS NULL THEN
    RAISE EXCEPTION 'FALHOU 1: pedido legítimo recusado: %', v_r.erro;
  END IF;
  v_n := v_n + 1;

  -- 2..8: cada abuso tem que ser recusado com a mensagem certa
  DECLARE
    casos jsonb := jsonb_build_array(
      jsonb_build_array('2 preço menor', jsonb_set(jsonb_set(jsonb_set(v_base, '{items,0,price}', '1'), '{subtotal}', '1'), '{total}', '1'), 'mudou'),
      jsonb_build_array('3 preço maior (carrinho velho)', jsonb_set(jsonb_set(jsonb_set(v_base, '{items,0,price}', to_jsonb(v_grande + 5)), '{subtotal}', to_jsonb(v_grande + 5)), '{total}', to_jsonb(v_grande + 5)), 'mudou'),
      jsonb_build_array('4 pizza como tamanho unica', jsonb_set(v_base, '{items,0,size}', '"unica"'), 'não está disponível'),
      jsonb_build_array('5 quantidade -1', jsonb_set(v_base, '{items,0,qty}', '-1'), 'Carrinho inválido'),
      jsonb_build_array('6 quantidade 1.5', jsonb_set(v_base, '{items,0,qty}', '1.5'), 'Carrinho inválido'),
      jsonb_build_array('7 quantidade "1e2"', jsonb_set(v_base, '{items,0,qty}', '"1e2"'), 'Carrinho inválido'),
      jsonb_build_array('8 total menor que o calculado', jsonb_set(v_base, '{total}', '1'), 'mudaram'),
      jsonb_build_array('9 entrega em bairro que não existe', jsonb_set(jsonb_set(v_base, '{delivery_type}', '"delivery"'), '{address}', '"Rua A, 1"') || '{"neighborhood":"Bairro Inexistente XYZ"}', 'Não entregamos'),
      jsonb_build_array('10 adicional inexistente', jsonb_set(v_base, '{items,0,adicionais}', '[{"name":"Ouro em pó","price":0}]'), 'adicional'),
      jsonb_build_array('10b adicionais como texto (travava o painel)', jsonb_set(v_base, '{items,0,adicionais}', '"Bacon extra grátis"'), 'Carrinho inválido'),
      jsonb_build_array('11 sem telefone', jsonb_set(v_base, '{customer_phone}', '"123"'), 'WhatsApp válido'),
      jsonb_build_array('11b telefone com dígito a mais', jsonb_set(v_base, '{customer_phone}', '"12 98123-45670"'), 'WhatsApp válido'),
      jsonb_build_array('12 pagamento inventado', jsonb_set(v_base, '{payment_method}', '"pago"'), 'pagamento inválida'),
      jsonb_build_array('13 sem itens', jsonb_set(v_base, '{items}', '[]'), 'Carrinho inválido'),
      jsonb_build_array('14 cupom inexistente', v_base || '{"coupon_code":"NAOEXISTE123"}', 'Cupom inválido')
    );
    caso jsonb;
    v_msg text;
  BEGIN
    FOR caso IN SELECT value FROM jsonb_array_elements(casos) LOOP
      v_msg := NULL;
      BEGIN
        SELECT * INTO v_r FROM public.place_order(caso -> 1);
        v_msg := coalesce(v_r.erro, 'ACEITO #' || v_r.order_number);
      EXCEPTION WHEN OTHERS THEN
        v_msg := SQLERRM;
      END;
      IF position((caso ->> 2) IN v_msg) = 0 THEN
        RAISE EXCEPTION 'FALHOU %: esperava "%", veio "%"', caso ->> 0, caso ->> 2, v_msg;
      END IF;
      v_n := v_n + 1;
    END LOOP;
  END;

  -- 15. borda: preço com borda é aceito; mesmo nome com borda e preço sem ela é recusado
  IF v_borda IS NOT NULL THEN
    v_item := jsonb_build_object('slug', v_slug, 'name', 'Teste (' || v_borda || ')', 'size', 'grande', 'qty', 1, 'price', v_grande + v_borda_grande);
    SELECT * INTO v_r FROM public.place_order(v_base || jsonb_build_object('items', jsonb_build_array(v_item), 'subtotal', v_grande + v_borda_grande, 'total', v_grande + v_borda_grande));
    IF v_r.id IS NULL THEN RAISE EXCEPTION 'FALHOU 15a: pizza com borda recusada: %', v_r.erro; END IF;
    BEGIN
      PERFORM public.place_order(v_base || jsonb_build_object('items', jsonb_build_array(v_item || jsonb_build_object('price', v_grande))));
      RAISE EXCEPTION 'FALHOU 15b: borda de graça aceita';
    EXCEPTION WHEN OTHERS THEN
      IF SQLERRM LIKE 'FALHOU%' THEN RAISE; END IF;
    END;
    v_n := v_n + 1;
  END IF;

  -- 16. adicional cobrado: aceito com preço certo
  IF v_adicional IS NOT NULL THEN
    v_item := jsonb_build_object('slug', v_slug, 'name', 'Teste', 'size', 'grande', 'qty', 2, 'price', v_grande + v_adicional_preco,
      'adicionais', jsonb_build_array(jsonb_build_object('name', v_adicional, 'price', v_adicional_preco)));
    SELECT * INTO v_r FROM public.place_order(v_base || jsonb_build_object('items', jsonb_build_array(v_item), 'subtotal', 2 * (v_grande + v_adicional_preco), 'total', 2 * (v_grande + v_adicional_preco)));
    IF v_r.id IS NULL THEN RAISE EXCEPTION 'FALHOU 16: adicional com preço certo recusado: %', v_r.erro; END IF;
    v_n := v_n + 1;
  END IF;

  -- 17. meia-a-meia cobra o sabor mais caro
  v_item := jsonb_build_object('slug', 'meia-' || v_slug || '-' || v_slug2, 'name', 'Meia teste', 'size', 'grande', 'qty', 1, 'price', greatest(v_grande, v_grande2));
  SELECT * INTO v_r FROM public.place_order(v_base || jsonb_build_object('items', jsonb_build_array(v_item), 'subtotal', greatest(v_grande, v_grande2), 'total', greatest(v_grande, v_grande2)));
  IF v_r.id IS NULL THEN RAISE EXCEPTION 'FALHOU 17: meia-a-meia legítima recusada: %', v_r.erro; END IF;
  v_n := v_n + 1;

  -- 18. entrega: taxa do bairro cadastrado
  IF v_bairro IS NOT NULL THEN
    SELECT * INTO v_r FROM public.place_order(v_base || jsonb_build_object('delivery_type', 'delivery', 'address', 'Rua Teste, 10', 'neighborhood', v_bairro, 'total', v_grande + v_taxa));
    IF v_r.id IS NULL THEN RAISE EXCEPTION 'FALHOU 18: entrega legítima recusada: %', v_r.erro; END IF;
    v_n := v_n + 1;
  END IF;

  -- 19. popup "primeira compra": telefone novo ganha; o mesmo telefone de novo, não (sem exceção)
  SELECT * INTO v_r FROM public.place_order(v_base || jsonb_build_object('customer_phone', v_tel_novo,
    'coupon_code', 'popteste', 'discount', round(v_grande * 0.1, 2), 'total', v_grande - round(v_grande * 0.1, 2)));
  IF v_r.id IS NULL THEN RAISE EXCEPTION 'FALHOU 19a: popup no 1º pedido recusado: %', v_r.erro; END IF;
  SELECT * INTO v_r FROM public.place_order(v_base || jsonb_build_object('customer_phone', '55' || regexp_replace(v_tel_novo, '\D', '', 'g'),
    'coupon_code', 'POPTESTE', 'discount', round(v_grande * 0.1, 2), 'total', v_grande - round(v_grande * 0.1, 2)));
  IF v_r.id IS NOT NULL OR coalesce(v_r.erro, '') NOT LIKE '%primeiro pedido%' THEN
    RAISE EXCEPTION 'FALHOU 19b: popup aceito no 2º pedido do mesmo telefone (%/%)', v_r.order_number, v_r.erro;
  END IF;
  -- 19c. o mesmo telefone com zero de discagem na frente também é "já pediu" (revisão cruzada nº 2)
  SELECT * INTO v_r FROM public.place_order(v_base || jsonb_build_object('customer_phone', '0' || v_tel_novo,
    'coupon_code', 'POPTESTE', 'discount', round(v_grande * 0.1, 2), 'total', v_grande - round(v_grande * 0.1, 2)));
  IF v_r.id IS NOT NULL OR coalesce(v_r.erro, '') NOT LIKE '%primeiro pedido%' THEN
    RAISE EXCEPTION 'FALHOU 19c: popup aceito com 0 na frente do telefone (%/%)', v_r.order_number, v_r.erro;
  END IF;
  v_n := v_n + 1;

  -- 20. cupom 1 por telefone: 2º uso recusado sem exceção
  SELECT * INTO v_r FROM public.place_order(v_base || jsonb_build_object('customer_phone', '(12) 96666-0001',
    'coupon_code', 'TESTE1PORTEL', 'discount', round(v_grande * 0.1, 2), 'total', v_grande - round(v_grande * 0.1, 2)));
  IF v_r.id IS NULL THEN RAISE EXCEPTION 'FALHOU 20a: cupom 1º uso recusado: %', v_r.erro; END IF;
  v_order_id := v_r.id;
  SELECT * INTO v_r FROM public.place_order(v_base || jsonb_build_object('customer_phone', '12966660001',
    'coupon_code', 'TESTE1PORTEL', 'discount', round(v_grande * 0.1, 2), 'total', v_grande - round(v_grande * 0.1, 2)));
  IF v_r.id IS NOT NULL OR coalesce(v_r.erro, '') NOT LIKE '%limite de usos deste cupom%' THEN
    RAISE EXCEPTION 'FALHOU 20b: cupom 1 por telefone usado 2x (%/%)', v_r.order_number, v_r.erro;
  END IF;
  v_n := v_n + 1;

  -- 21. cupom de 1 uso no total: 2º telefone recusado
  SELECT * INTO v_r FROM public.place_order(v_base || jsonb_build_object('customer_phone', '(12) 95555-0001',
    'coupon_code', 'TESTE1USO', 'discount', 5, 'total', v_grande - 5));
  IF v_r.id IS NULL THEN RAISE EXCEPTION 'FALHOU 21a: cupom de 1 uso recusado no 1º uso: %', v_r.erro; END IF;
  -- recusa de cupom responde {erro} e conta na cota (não exceção: exceção desfaz a contagem)
  SELECT * INTO v_r FROM public.place_order(v_base || jsonb_build_object('customer_phone', '(12) 95555-0002',
    'coupon_code', 'TESTE1USO', 'discount', 5, 'total', v_grande - 5));
  IF v_r.id IS NOT NULL OR coalesce(v_r.erro, '') NOT LIKE '%limite máximo%' THEN
    RAISE EXCEPTION 'FALHOU 21b: cupom de 1 uso aceito 2 vezes (%/%)', v_r.order_number, v_r.erro;
  END IF;
  v_n := v_n + 1;

  -- ---------------------------------------------------------------- de volta como dono
  RESET ROLE;

  -- 22. as recusas de cupom (popup e limite por telefone) contaram como tentativa do IP
  SELECT count(*) INTO v_count FROM public.coupon_lookup_limits
    WHERE ip_hash = encode(sha256(convert_to('203.0.113.77', 'UTF8')), 'hex');
  IF v_count < 4 THEN RAISE EXCEPTION 'FALHOU 22: recusas de cupom não contaram (%)', v_count; END IF;
  v_n := v_n + 1;

  -- 23. cancelar pedido com cupom devolve o uso por telefone E no total
  UPDATE public.orders SET status = 'cancelado' WHERE id = v_order_id;
  IF EXISTS (SELECT 1 FROM public.coupon_redemptions WHERE order_id = v_order_id)
     OR (SELECT uses_count FROM public.coupons WHERE code = 'TESTE1PORTEL') <> 0 THEN
    RAISE EXCEPTION 'FALHOU 23: cancelar não devolveu o cupom';
  END IF;
  v_n := v_n + 1;

  -- 24. excluir pedido (não cancelado) com cupom devolve o uso no total
  DELETE FROM public.orders WHERE coupon_code = 'TESTE1USO';
  IF (SELECT uses_count FROM public.coupons WHERE code = 'TESTE1USO') <> 0 THEN
    RAISE EXCEPTION 'FALHOU 24: excluir pedido não devolveu o uso do cupom';
  END IF;
  v_n := v_n + 1;

  -- 25. número de pedido não repete e vem do banco quando o painel não manda
  INSERT INTO public.orders (id, customer_name, items) VALUES ('ord_teste_painel', 'Painel', '[]');
  IF (SELECT order_number FROM public.orders WHERE id = 'ord_teste_painel') IS NULL THEN
    RAISE EXCEPTION 'FALHOU 25a: pedido do painel sem número';
  END IF;
  BEGIN
    INSERT INTO public.orders (id, order_number, customer_name, items)
      SELECT 'ord_teste_dup', order_number, 'Dup', '[]' FROM public.orders WHERE id = 'ord_teste_painel';
    RAISE EXCEPTION 'FALHOU 25b: número de pedido repetido aceito';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  v_n := v_n + 1;

  -- 26. site_media: gravar uma chave não apaga as outras (dois aparelhos)
  UPDATE public.store_settings SET site_media = '{"theme":{"name":"x"}}'::jsonb WHERE id = 1;
  IF (SELECT site_media ->> 'couponsEnabled' FROM public.store_settings WHERE id = 1) IS DISTINCT FROM 'true' THEN
    RAISE EXCEPTION 'FALHOU 26: gravar o tema apagou outras chaves do site_media';
  END IF;
  v_n := v_n + 1;

  -- 31. o nome que a cozinha lê vem do cardápio, não do navegador (revisão cruzada nº 2, Gemini)
  PERFORM set_config('request.headers', '{"cf-connecting-ip":"203.0.113.31"}', true);
  SELECT * INTO v_r FROM public.place_order(v_base || jsonb_build_object('items', jsonb_build_array(
    jsonb_build_object('slug', v_slug, 'name', 'Camarão Grande (Borda de Mussarela)', 'size', 'grande',
      'qty', 1, 'price', v_grande, 'campo_extra', 'lixo'))));
  IF v_r.id IS NULL
     OR (SELECT items -> 0 ->> 'name' FROM public.orders WHERE id = v_r.id)
        IS DISTINCT FROM (SELECT name FROM public.products WHERE slug = v_slug)
     OR (SELECT items -> 0 ? 'campo_extra' FROM public.orders WHERE id = v_r.id) THEN
    RAISE EXCEPTION 'FALHOU 31: nome/campos do item vieram do navegador (%)',
      (SELECT items FROM public.orders WHERE id = v_r.id);
  END IF;
  v_n := v_n + 1;

  -- 32. tipo errado na raiz não gasta número de pedido; popup com desconto 0 conta na cota;
  --     telefone com 20 zeros na frente (31 caracteres) é recusado (conferência, Gemini)
  SELECT last_value INTO v_count FROM public.orders_order_number_seq;
  PERFORM set_config('request.headers', '{"cf-connecting-ip":"203.0.113.32"}', true);
  SET LOCAL ROLE anon;
  BEGIN
    PERFORM public.place_order(v_base || '{"subtotal":"abc","marketing_opt_in":"abc"}');
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  SELECT * INTO v_r FROM public.place_order(v_base || '{"customer_phone":"(12) 91234-0032","coupon_code":"POPTESTE","discount":0}');
  IF v_r.id IS NOT NULL OR v_r.erro NOT LIKE '%mudaram%' THEN RAISE EXCEPTION 'FALHOU 32b: %', v_r.erro; END IF;
  BEGIN
    PERFORM public.place_order(jsonb_set(v_base, '{customer_phone}', to_jsonb(repeat('0', 20) || '12990001001')));
    RAISE EXCEPTION 'FALHOU 32c: telefone de 31 caracteres aceito';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT LIKE '%WhatsApp válido%' THEN RAISE EXCEPTION 'FALHOU 32c: %', SQLERRM; END IF;
  END;
  RESET ROLE;
  IF (SELECT last_value FROM public.orders_order_number_seq) <> v_count THEN
    RAISE EXCEPTION 'FALHOU 32a: tentativa recusada gastou número de pedido';
  END IF;
  IF (SELECT count(*) FROM public.coupon_lookup_limits
      WHERE ip_hash = encode(sha256(convert_to('203.0.113.32', 'UTF8')), 'hex')) <> 1 THEN
    RAISE EXCEPTION 'FALHOU 32b: popup com desconto 0 não contou na cota';
  END IF;
  v_n := v_n + 1;

  -- 27. produto pausado não é vendido
  UPDATE public.store_ops_public SET paused_product_ids = jsonb_build_array(v_pid) WHERE id = 1;
  SET LOCAL ROLE anon;
  BEGIN
    PERFORM public.place_order(v_base);
    RAISE EXCEPTION 'FALHOU 27: produto pausado vendido';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT LIKE '%não está disponível%' THEN RAISE EXCEPTION 'FALHOU 27: %', SQLERRM; END IF;
  END;
  RESET ROLE;
  v_n := v_n + 1;

  -- 28. visitante não grava direto (sem permissão) e logado sem admin muda 0 linhas (RLS)
  v_count := 0;
  BEGIN
    SET LOCAL ROLE anon;
    UPDATE public.products SET grande = 1;
    GET DIAGNOSTICS v_count = ROW_COUNT;
  EXCEPTION WHEN insufficient_privilege THEN v_count := 0;
  END;
  RESET ROLE;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FALHOU 28a: visitante alterou % produtos', v_count; END IF;
  PERFORM set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
  SET LOCAL ROLE authenticated;
  UPDATE public.orders SET courier = 'Invasor';
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RESET ROLE;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FALHOU 28b: logado sem admin alterou % pedidos', v_count; END IF;
  v_n := v_n + 1;

  -- 29. loja fechada não recebe pedido
  UPDATE public.store_settings SET is_open = false WHERE id = 1;
  SET LOCAL ROLE anon;
  BEGIN
    PERFORM public.place_order(v_base);
    RAISE EXCEPTION 'FALHOU 29: pedido aceito com a loja fechada';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT LIKE '%fechada%' THEN RAISE EXCEPTION 'FALHOU 29: %', SQLERRM; END IF;
  END;
  RESET ROLE;
  v_n := v_n + 1;

  -- 30. limite de 10 pedidos por IP em 10 minutos
  UPDATE public.store_settings SET is_open = true WHERE id = 1;
  UPDATE public.store_ops_public SET paused_product_ids = '[]'::jsonb WHERE id = 1;
  PERFORM set_config('request.headers', '{"cf-connecting-ip":"203.0.113.88"}', true);
  SET LOCAL ROLE anon;
  FOR v_count IN 1..10 LOOP
    PERFORM public.place_order(v_base);
  END LOOP;
  BEGIN
    PERFORM public.place_order(v_base);
    RAISE EXCEPTION 'FALHOU 30: 11º pedido do mesmo IP aceito';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT LIKE '%Muitos pedidos%' THEN RAISE EXCEPTION 'FALHOU 30: %', SQLERRM; END IF;
  END;
  RESET ROLE;
  v_n := v_n + 1;

  PERFORM setval('public.orders_order_number_seq', v_seq_last, v_seq_called);
  RAISE EXCEPTION 'TODOS OS TESTES PASSARAM (%)', v_n;
EXCEPTION WHEN OTHERS THEN
  -- volta a numeração mesmo quando um teste falha (sequência não é desfeita pelo ROLLBACK)
  PERFORM setval('public.orders_order_number_seq', v_seq_last, v_seq_called);
  RAISE;
END
$teste$;
