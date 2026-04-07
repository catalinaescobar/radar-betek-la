
-- Secure diagnosticos_org INSERT
DROP POLICY IF EXISTS "Anyone can insert diagnostico org" ON diagnosticos_org;

CREATE POLICY "auth inserta diagnostico org"
ON diagnosticos_org
FOR INSERT
TO authenticated
WITH CHECK (creado_por = auth.uid());
