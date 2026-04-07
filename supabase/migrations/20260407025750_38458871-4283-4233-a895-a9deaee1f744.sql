
-- 1. Drop the insecure open SELECT policy
DROP POLICY IF EXISTS "Anyone can view invitacion by token" ON invitaciones;

-- 2. RPC: validate a token (used by anonymous collaborators entering via shared link)
CREATE OR REPLACE FUNCTION public.verificar_token_invitacion(p_token text)
RETURNS TABLE (
  empresa_id uuid,
  expira_en timestamptz,
  usada boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT i.empresa_id, i.expira_en, i.usada
  FROM invitaciones i
  WHERE i.token = p_token
  LIMIT 1;
$$;

-- 3. RPC: check if email already has invitation for empresa (duplicate check)
CREATE OR REPLACE FUNCTION public.verificar_email_invitacion(p_email text, p_empresa_id uuid)
RETURNS TABLE (
  id uuid,
  usada boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT i.id, i.usada
  FROM invitaciones i
  WHERE i.email = p_email
    AND i.empresa_id = p_empresa_id
  LIMIT 1;
$$;
