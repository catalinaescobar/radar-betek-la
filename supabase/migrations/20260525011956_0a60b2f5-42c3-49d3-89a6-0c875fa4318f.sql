
ALTER TABLE public.ciber_diagnosticos_org
  ALTER COLUMN empresa_id DROP NOT NULL,
  ALTER COLUMN creado_por DROP NOT NULL;

ALTER TABLE public.ciber_diagnosticos_org
  ADD COLUMN IF NOT EXISTS cargo_respondiente TEXT,
  ADD COLUMN IF NOT EXISTS empresa_nombre TEXT;

DROP POLICY IF EXISTS "auth inserta ciber diagnostico org" ON public.ciber_diagnosticos_org;
DROP POLICY IF EXISTS "insert_own" ON public.ciber_diagnosticos_org;
DROP POLICY IF EXISTS "public_insert" ON public.ciber_diagnosticos_org;

CREATE POLICY "public_insert"
  ON public.ciber_diagnosticos_org
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);
