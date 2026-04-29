-- 1) Drop the permissive anon INSERT policy on invitaciones
DROP POLICY IF EXISTS "Anon can self-register invitacion via public link" ON public.invitaciones;

-- 2) Create secure RPC for public self-registration with strict validation
CREATE OR REPLACE FUNCTION public.crear_invitacion_publica(
  p_empresa_id uuid,
  p_email text,
  p_nombre text DEFAULT NULL,
  p_area text DEFAULT NULL
)
RETURNS TABLE(id uuid, empresa_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_dominio_empresa text;
  v_dominio_email text;
  v_email_clean text;
  v_existing_id uuid;
  v_existing_used boolean;
  v_new_id uuid;
BEGIN
  -- Basic input validation
  IF p_empresa_id IS NULL THEN
    RAISE EXCEPTION 'empresa_id requerido';
  END IF;

  IF p_email IS NULL OR length(trim(p_email)) = 0 THEN
    RAISE EXCEPTION 'email requerido';
  END IF;

  v_email_clean := lower(trim(p_email));

  IF v_email_clean !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' THEN
    RAISE EXCEPTION 'Formato de email no válido';
  END IF;

  -- 2.a) Verify empresa exists and has dominio_email configured
  SELECT lower(trim(dominio_email)) INTO v_dominio_empresa
  FROM public.empresas
  WHERE id = p_empresa_id;

  IF v_dominio_empresa IS NULL OR length(v_dominio_empresa) = 0 THEN
    RAISE EXCEPTION 'La empresa no permite auto-registro público (sin dominio configurado)';
  END IF;

  -- 2.b) Verify email domain matches empresa dominio_email
  v_dominio_email := split_part(v_email_clean, '@', 2);

  IF v_dominio_email IS DISTINCT FROM v_dominio_empresa THEN
    RAISE EXCEPTION 'El correo debe pertenecer al dominio %', v_dominio_empresa;
  END IF;

  -- 2.c) Check existing pending invitation
  SELECT i.id, i.usada INTO v_existing_id, v_existing_used
  FROM public.invitaciones i
  WHERE i.empresa_id = p_empresa_id
    AND lower(trim(i.email)) = v_email_clean
  ORDER BY i.created_at DESC
  LIMIT 1;

  IF v_existing_id IS NOT NULL AND COALESCE(v_existing_used, false) = false THEN
    -- Return the existing pending invitation instead of duplicating
    RETURN QUERY SELECT v_existing_id, p_empresa_id;
    RETURN;
  END IF;

  -- 2.d) Insert new invitation
  INSERT INTO public.invitaciones (empresa_id, email, nombre, area, usada)
  VALUES (
    p_empresa_id,
    v_email_clean,
    NULLIF(trim(COALESCE(p_nombre, '')), ''),
    NULLIF(trim(COALESCE(p_area, '')), ''),
    false
  )
  RETURNING invitaciones.id INTO v_new_id;

  RETURN QUERY SELECT v_new_id, p_empresa_id;
END;
$$;

-- 3) Grant execute to anon and authenticated (this is a public self-registration flow)
REVOKE EXECUTE ON FUNCTION public.crear_invitacion_publica(uuid, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.crear_invitacion_publica(uuid, text, text, text) TO anon, authenticated;