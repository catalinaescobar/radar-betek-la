CREATE OR REPLACE FUNCTION public.crear_invitacion_publica(p_empresa_id uuid, p_email text, p_nombre text DEFAULT NULL::text, p_area text DEFAULT NULL::text)
 RETURNS TABLE(id uuid, empresa_id uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_email_clean text;
  v_existing_id uuid;
  v_existing_used boolean;
  v_new_id uuid;
  v_empresa_exists boolean;
BEGIN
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

  SELECT EXISTS (SELECT 1 FROM public.empresas e WHERE e.id = p_empresa_id) INTO v_empresa_exists;
  IF NOT v_empresa_exists THEN
    RAISE EXCEPTION 'Empresa no encontrada';
  END IF;

  SELECT i.id, i.usada INTO v_existing_id, v_existing_used
  FROM public.invitaciones i
  WHERE i.empresa_id = p_empresa_id
    AND lower(trim(i.email)) = v_email_clean
  ORDER BY i.created_at DESC
  LIMIT 1;

  IF v_existing_id IS NOT NULL AND COALESCE(v_existing_used, false) = false THEN
    RETURN QUERY SELECT v_existing_id, p_empresa_id;
    RETURN;
  END IF;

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
$function$;