ALTER TABLE public.diagnosticos_ind
  ADD COLUMN IF NOT EXISTS nombre text,
  ADD COLUMN IF NOT EXISTS email text;