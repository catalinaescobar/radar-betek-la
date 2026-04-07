
-- Drop insecure INSERT policy
DROP POLICY IF EXISTS "Anyone can insert eventos" ON eventos;

-- Authenticated users must set perfil_id = their own id
CREATE POLICY "auth inserta sus propios eventos"
ON eventos
FOR INSERT
TO authenticated
WITH CHECK (perfil_id = auth.uid());

-- Anonymous users can only insert events without perfil_id
CREATE POLICY "anon inserta eventos sin perfil"
ON eventos
FOR INSERT
TO anon
WITH CHECK (perfil_id IS NULL);

-- Users can view their own events
CREATE POLICY "usuario ve sus propios eventos"
ON eventos
FOR SELECT
TO authenticated
USING (perfil_id = auth.uid());
