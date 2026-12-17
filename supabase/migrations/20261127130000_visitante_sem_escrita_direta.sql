-- Privilégio mínimo (revisão cruzada nº 2, Claude): o visitante (anon) só lê as tabelas públicas;
-- pedido, cupom e rastreio passam pelas funções place_order / find_coupon / get_order_tracking.
-- Antes ele tinha INSERT/UPDATE/DELETE/TRUNCATE em todas (as regras RLS barravam, mas no treino a
-- tentativa barrada de gravar pedido ainda gastava um número da sequência).
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON
  public.addons, public.categories, public.coupon_redemptions, public.coupons, public.crusts,
  public.delivery_neighborhoods, public.order_tracking, public.orders, public.products,
  public.store_ops_public, public.store_settings
  FROM anon;
-- Ninguém do site esvazia tabela nem cria gatilho (TRUNCATE nem passa pelas regras RLS)
REVOKE TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON SEQUENCE public.orders_order_number_seq FROM anon;
