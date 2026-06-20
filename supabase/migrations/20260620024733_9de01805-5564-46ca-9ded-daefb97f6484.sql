CREATE OR REPLACE FUNCTION public.get_total_diagnosticos_publico()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (
    (SELECT COUNT(*) FROM public.diagnosticos_org)
    + (SELECT COUNT(*) FROM public.diagnosticos_ind)
    + (SELECT COUNT(*) FROM public.ciber_diagnosticos_org)
  )::int;
$$;

GRANT EXECUTE ON FUNCTION public.get_total_diagnosticos_publico() TO anon, authenticated;