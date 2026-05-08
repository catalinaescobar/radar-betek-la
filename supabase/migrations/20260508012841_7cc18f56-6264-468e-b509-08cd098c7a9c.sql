ALTER TABLE public.diagnosticos_ind ADD COLUMN IF NOT EXISTS origen text;
ALTER TABLE public.diagnosticos_ind DROP CONSTRAINT IF EXISTS diagnosticos_ind_origen_check;
ALTER TABLE public.diagnosticos_ind ADD CONSTRAINT diagnosticos_ind_origen_check CHECK (origen IS NULL OR origen IN ('token','dominio'));