-- Secure RPC: anon/authenticated can mark an invitation as used only by presenting the token
CREATE OR REPLACE FUNCTION public.marcar_invitacion_usada(p_token text, p_nombre text DEFAULT NULL, p_area text DEFAULT NULL, p_email text DEFAULT NULL)
RETURNS TABLE(id uuid, empresa_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_empresa_id uuid;
BEGIN
  IF p_token IS NULL OR length(trim(p_token)) = 0 THEN
    RAISE EXCEPTION 'Token requerido';
  END IF;

  SELECT i.id, i.empresa_id INTO v_id, v_empresa_id
  FROM public.invitaciones i
  WHERE i.token = p_token
    AND COALESCE(i.usada, false) = false
  LIMIT 1;

  IF v_id IS NULL THEN
    RAISE EXCEPTION 'Invitación no encontrada o ya utilizada';
  END IF;

  UPDATE public.invitaciones
  SET usada = true,
      nombre = COALESCE(NULLIF(trim(p_nombre), ''), nombre),
      area = COALESCE(NULLIF(trim(p_area), ''), area),
      email = COALESCE(NULLIF(trim(p_email), ''), email)
  WHERE id = v_id;

  RETURN QUERY SELECT v_id, v_empresa_id;
END;
$$;

REVOKE ALL ON FUNCTION public.marcar_invitacion_usada(text, text, text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.marcar_invitacion_usada(text, text, text, text) TO anon, authenticated;

-- Remove the permissive anon UPDATE policy that allowed tampering with any pending invitation
DROP POLICY IF EXISTS "Anon can mark own invitacion as used" ON public.invitaciones;