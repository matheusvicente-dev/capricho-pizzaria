-- O site filtra adicionais por "available" e o painel grava esse campo, mas a coluna não
-- existia: os adicionais nunca apareciam para o cliente e criar adicional no painel falhava.
ALTER TABLE public.addons ADD COLUMN IF NOT EXISTS available boolean NOT NULL DEFAULT true;

NOTIFY pgrst, 'reload schema';
