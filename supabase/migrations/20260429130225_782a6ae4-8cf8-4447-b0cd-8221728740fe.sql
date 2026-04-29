
-- ============================================================
-- 1) Fix search_path on the 4 functions missing it
-- ============================================================
ALTER FUNCTION public.enqueue_email(text, jsonb) SET search_path = public, pg_temp;
ALTER FUNCTION public.delete_email(text, bigint) SET search_path = public, pg_temp;
ALTER FUNCTION public.read_email_batch(text, integer, integer) SET search_path = public, pg_temp;
ALTER FUNCTION public.move_to_dlq(text, text, bigint, jsonb) SET search_path = public, pg_temp;

-- ============================================================
-- 2) Lock down EXECUTE on all SECURITY DEFINER functions
-- Strategy: revoke from PUBLIC, then grant explicitly to roles that need it
-- ============================================================

-- ----- Internal-only (no client access at all) -----
REVOKE EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.delete_email(text, bigint) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_invitacion_quota() FROM PUBLIC, anon, authenticated;

-- ----- Anon needed (public flows: dominio check, token validation, anon RLS check) -----
REVOKE EXECUTE ON FUNCTION public.check_empresa_dominio(text) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.check_empresa_dominio(text) TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.verificar_token_invitacion(text) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.verificar_token_invitacion(text) TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.get_empresa_publica(uuid) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.get_empresa_publica(uuid) TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.empresa_exists(uuid) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.empresa_exists(uuid) TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.marcar_invitacion_usada(text, text, text, text) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.marcar_invitacion_usada(text, text, text, text) TO anon, authenticated;

-- ----- Authenticated only -----
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.get_my_empresa_id() FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.get_my_empresa_id() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.assign_admin_empresa_role() FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.assign_admin_empresa_role() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.verificar_email_invitacion(text, uuid) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.verificar_email_invitacion(text, uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.admin_list_empresas() FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.admin_list_empresas() TO authenticated;
