-- Motoboy e pós-venda ficam no próprio pedido (orders.courier / orders.post_sale_sent_at, migration
-- 20261126230000). O site publicado (commit 0c5eece) não usa mais estas colunas, que estavam vazias.
ALTER TABLE public.store_ops_admin
  DROP COLUMN IF EXISTS order_couriers,
  DROP COLUMN IF EXISTS sent_post_sale_orders;

NOTIFY pgrst, 'reload schema';
