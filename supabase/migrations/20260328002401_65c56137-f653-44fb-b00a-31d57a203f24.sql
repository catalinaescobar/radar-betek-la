
ALTER TABLE empresas ADD COLUMN IF NOT EXISTS dominio_email text;
CREATE INDEX IF NOT EXISTS idx_empresas_dominio ON empresas (dominio_email);

CREATE TABLE IF NOT EXISTS soporte_acceso (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text,
  email text NOT NULL,
  dominio text,
  mensaje text,
  estado text DEFAULT 'pendiente',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE soporte_acceso ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert soporte_acceso"
ON soporte_acceso FOR INSERT
TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Admin betek can view soporte_acceso"
ON soporte_acceso FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin_betek'));

CREATE POLICY "Admin betek can update soporte_acceso"
ON soporte_acceso FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'admin_betek'));
