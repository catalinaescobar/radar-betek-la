
-- 1. Drop insecure INSERT policies
DROP POLICY IF EXISTS "Users can insert own profile" ON perfiles;
DROP POLICY IF EXISTS "usuarios pueden crear su perfil" ON perfiles;

-- 2. Secure INSERT — only authenticated, only own id
CREATE POLICY "usuario inserta su propio perfil"
ON perfiles
FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid());

-- 3. Recreate UPDATE policy (drop old variants first)
DROP POLICY IF EXISTS "Users can update own profile" ON perfiles;
DROP POLICY IF EXISTS "usuario puede actualizar su perfil" ON perfiles;

CREATE POLICY "usuario actualiza su propio perfil"
ON perfiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- 4. Recreate user SELECT policy (drop old variant)
DROP POLICY IF EXISTS "Users can view own profile" ON perfiles;
DROP POLICY IF EXISTS "usuario ve su propio perfil" ON perfiles;

CREATE POLICY "usuario ve su propio perfil"
ON perfiles
FOR SELECT
TO authenticated
USING (id = auth.uid());
