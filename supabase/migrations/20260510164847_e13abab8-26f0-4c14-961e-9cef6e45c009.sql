CREATE OR REPLACE FUNCTION public.get_diagnostico_ind_publico(p_id uuid)
RETURNS TABLE(id uuid, nombre text, scores jsonb, created_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT d.id, d.nombre, d.scores, d.created_at
  FROM public.diagnosticos_ind d
  WHERE d.id = p_id
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_diagnostico_ind_publico(uuid) TO anon, authenticated;