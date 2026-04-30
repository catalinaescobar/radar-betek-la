
ALTER TABLE public.diagnosticos_org
  ADD COLUMN IF NOT EXISTS email_respondiente text,
  ADD COLUMN IF NOT EXISTS nombre_respondiente text,
  ADD COLUMN IF NOT EXISTS nombre_empresa text;

-- Reasignar diagnóstico de Makaia duplicada a la original
UPDATE public.diagnosticos_org
SET empresa_id = 'b24e67e1-ce13-415b-8bbe-a62ead7b7194'
WHERE empresa_id = '990ce587-ab2c-4a42-86b8-5631e0477b05';

-- Eliminar empresa Makaia duplicada
DELETE FROM public.empresas
WHERE id = '990ce587-ab2c-4a42-86b8-5631e0477b05';
