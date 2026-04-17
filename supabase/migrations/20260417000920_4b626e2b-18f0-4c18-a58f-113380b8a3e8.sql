
-- Clean up any constraints leftover from failed prior runs
ALTER TABLE public.empresas DROP CONSTRAINT IF EXISTS empresas_nombre_length;
ALTER TABLE public.empresas DROP CONSTRAINT IF EXISTS empresas_sector_length;
ALTER TABLE public.empresas DROP CONSTRAINT IF EXISTS empresas_tamano_length;
ALTER TABLE public.empresas DROP CONSTRAINT IF EXISTS empresas_dominio_length;
ALTER TABLE public.referidos DROP CONSTRAINT IF EXISTS referidos_nombre_colab_length;
ALTER TABLE public.referidos DROP CONSTRAINT IF EXISTS referidos_nombre_empresa_length;
ALTER TABLE public.referidos DROP CONSTRAINT IF EXISTS referidos_email_length;
ALTER TABLE public.referidos DROP CONSTRAINT IF EXISTS referidos_contacto_nombre_length;
ALTER TABLE public.referidos DROP CONSTRAINT IF EXISTS referidos_contacto_whatsapp_length;
ALTER TABLE public.soporte_acceso DROP CONSTRAINT IF EXISTS soporte_email_length;
ALTER TABLE public.soporte_acceso DROP CONSTRAINT IF EXISTS soporte_nombre_length;
ALTER TABLE public.soporte_acceso DROP CONSTRAINT IF EXISTS soporte_dominio_length;
ALTER TABLE public.soporte_acceso DROP CONSTRAINT IF EXISTS soporte_mensaje_length;

-- 1. EMPRESAS: drop overly broad anon SELECT, add scoped RPCs
DROP POLICY IF EXISTS "Anon can view empresa by id" ON public.empresas;

CREATE OR REPLACE FUNCTION public.check_empresa_dominio(p_dominio text)
RETURNS TABLE(id uuid, nombre text, plan text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT e.id, e.nombre, e.plan
  FROM public.empresas e
  WHERE e.dominio_email = lower(trim(p_dominio))
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_empresa_publica(p_id uuid)
RETURNS TABLE(id uuid, nombre text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT e.id, e.nombre
  FROM public.empresas e
  WHERE e.id = p_id
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.check_empresa_dominio(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_empresa_publica(uuid) TO anon, authenticated;

-- 2. DIAGNOSTICOS_IND: tighten insert
DROP POLICY IF EXISTS "insert diagnostico individual" ON public.diagnosticos_ind;

CREATE POLICY "anon insert diagnostico ind sin perfil"
ON public.diagnosticos_ind
FOR INSERT
TO anon
WITH CHECK (perfil_id IS NULL);

CREATE POLICY "auth insert diagnostico ind propio"
ON public.diagnosticos_ind
FOR INSERT
TO authenticated
WITH CHECK (perfil_id = auth.uid() OR perfil_id IS NULL);

-- 3. DIAGNOSTICOS_ORG: enforce empresa_id matches user's empresa
DROP POLICY IF EXISTS "auth inserta diagnostico org" ON public.diagnosticos_org;

CREATE POLICY "auth inserta diagnostico org"
ON public.diagnosticos_org
FOR INSERT
TO authenticated
WITH CHECK (
  creado_por = auth.uid()
  AND (empresa_id IS NULL OR empresa_id = public.get_my_empresa_id())
);

-- 4. USER_ROLES: explicit deny for client mutations (idempotent)
DROP POLICY IF EXISTS "Deny client insert on user_roles" ON public.user_roles;
DROP POLICY IF EXISTS "Deny client update on user_roles" ON public.user_roles;
DROP POLICY IF EXISTS "Deny client delete on user_roles" ON public.user_roles;

CREATE POLICY "Deny client insert on user_roles"
ON public.user_roles
AS RESTRICTIVE
FOR INSERT
TO anon, authenticated
WITH CHECK (false);

CREATE POLICY "Deny client update on user_roles"
ON public.user_roles
AS RESTRICTIVE
FOR UPDATE
TO anon, authenticated
USING (false)
WITH CHECK (false);

CREATE POLICY "Deny client delete on user_roles"
ON public.user_roles
AS RESTRICTIVE
FOR DELETE
TO anon, authenticated
USING (false);

-- 5. Length limits on public-writable tables (NOT VALID to skip existing data)
ALTER TABLE public.empresas
  ADD CONSTRAINT empresas_nombre_length CHECK (char_length(nombre) BETWEEN 1 AND 500) NOT VALID;
ALTER TABLE public.empresas
  ADD CONSTRAINT empresas_sector_length CHECK (sector IS NULL OR char_length(sector) <= 200) NOT VALID;
ALTER TABLE public.empresas
  ADD CONSTRAINT empresas_tamano_length CHECK (tamano IS NULL OR char_length(tamano) <= 100) NOT VALID;
ALTER TABLE public.empresas
  ADD CONSTRAINT empresas_dominio_length CHECK (dominio_email IS NULL OR char_length(dominio_email) <= 255) NOT VALID;

ALTER TABLE public.referidos
  ADD CONSTRAINT referidos_nombre_colab_length CHECK (char_length(nombre_colaborador) BETWEEN 1 AND 500) NOT VALID;
ALTER TABLE public.referidos
  ADD CONSTRAINT referidos_nombre_empresa_length CHECK (char_length(nombre_empresa) BETWEEN 1 AND 500) NOT VALID;
ALTER TABLE public.referidos
  ADD CONSTRAINT referidos_email_length CHECK (char_length(contacto_email) BETWEEN 3 AND 255) NOT VALID;
ALTER TABLE public.referidos
  ADD CONSTRAINT referidos_contacto_nombre_length CHECK (contacto_nombre IS NULL OR char_length(contacto_nombre) <= 500) NOT VALID;
ALTER TABLE public.referidos
  ADD CONSTRAINT referidos_contacto_whatsapp_length CHECK (contacto_whatsapp IS NULL OR char_length(contacto_whatsapp) <= 50) NOT VALID;

ALTER TABLE public.soporte_acceso
  ADD CONSTRAINT soporte_email_length CHECK (char_length(email) BETWEEN 3 AND 255) NOT VALID;
ALTER TABLE public.soporte_acceso
  ADD CONSTRAINT soporte_nombre_length CHECK (nombre IS NULL OR char_length(nombre) <= 500) NOT VALID;
ALTER TABLE public.soporte_acceso
  ADD CONSTRAINT soporte_dominio_length CHECK (dominio IS NULL OR char_length(dominio) <= 255) NOT VALID;
ALTER TABLE public.soporte_acceso
  ADD CONSTRAINT soporte_mensaje_length CHECK (mensaje IS NULL OR char_length(mensaje) <= 5000) NOT VALID;
