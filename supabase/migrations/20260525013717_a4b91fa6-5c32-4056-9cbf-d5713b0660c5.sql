SELECT policyname, cmd, roles::text, with_check
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'ciber_diagnosticos_org';

DO $$
DECLARE pol record;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'ciber_diagnosticos_org'
      AND cmd = 'INSERT'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.ciber_diagnosticos_org', pol.policyname);
  END LOOP;
END $$;

CREATE POLICY "public_insert" ON public.ciber_diagnosticos_org
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);