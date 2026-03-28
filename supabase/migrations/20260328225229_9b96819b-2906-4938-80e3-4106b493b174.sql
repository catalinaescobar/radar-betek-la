DROP POLICY IF EXISTS "colaborador puede guardar diagnostico" ON diagnosticos_ind;
DROP POLICY IF EXISTS "permitir insert diagnostico individual" ON diagnosticos_ind;
DROP POLICY IF EXISTS "Anon can insert diagnostico ind with token" ON diagnosticos_ind;
DROP POLICY IF EXISTS "Insert own diagnostico ind" ON diagnosticos_ind;

CREATE POLICY "insert diagnostico individual"
ON diagnosticos_ind
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

ALTER TABLE diagnosticos_ind ENABLE ROW LEVEL SECURITY;