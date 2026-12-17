-- Fotos editáveis do site (carrossel do topo e seção "A Casa").
-- Aditiva: não altera nenhum dado existente.
ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS site_media jsonb NOT NULL DEFAULT '{}'::jsonb;

NOTIFY pgrst, 'reload schema';
