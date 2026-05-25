DROP POLICY IF EXISTS "insert_own" ON public.ciber_diagnosticos_org;
DROP POLICY IF EXISTS "public_insert" ON public.ciber_diagnosticos_org;

CREATE POLICY "public_insert" ON public.ciber_diagnosticos_org
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);