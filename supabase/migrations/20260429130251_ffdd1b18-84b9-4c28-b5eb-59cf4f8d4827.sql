
REVOKE EXECUTE ON FUNCTION public.admin_list_empresas() FROM anon;
REVOKE EXECUTE ON FUNCTION public.assign_admin_empresa_role() FROM anon;
REVOKE EXECUTE ON FUNCTION public.verificar_email_invitacion(text, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_my_empresa_id() FROM anon;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon;
