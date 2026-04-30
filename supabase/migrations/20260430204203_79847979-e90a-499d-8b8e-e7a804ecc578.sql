DO $$
DECLARE
  v_ids uuid[] := ARRAY[
    'cdc7a337-fe50-4185-a862-882f95920edd'::uuid,
    'a92818ab-3993-4c5a-bd4d-7b97d70f2c0e'::uuid,
    '7f524be9-3b4b-47b2-80df-f5ac329cdf58'::uuid
  ];
  v_emails text[] := ARRAY['alianzas@corpoayapel.org','iespitiar@gmail.com','asistente9004@gmail.com'];
BEGIN
  DELETE FROM public.diagnosticos_ind WHERE perfil_id = ANY(v_ids) OR lower(email) = ANY(v_emails);
  DELETE FROM public.diagnosticos_org WHERE creado_por = ANY(v_ids) OR lower(email_respondiente) = ANY(v_emails);
  DELETE FROM public.pulsos WHERE perfil_id = ANY(v_ids);
  DELETE FROM public.eventos WHERE perfil_id = ANY(v_ids);
  DELETE FROM public.user_roles WHERE user_id = ANY(v_ids);
  DELETE FROM public.invitaciones WHERE lower(email) = ANY(v_emails);
  DELETE FROM public.leads_individuales WHERE lower(email) = ANY(v_emails);
  DELETE FROM public.email_send_log WHERE lower(recipient_email) = ANY(v_emails);
  DELETE FROM public.email_unsubscribe_tokens WHERE lower(email) = ANY(v_emails);
  DELETE FROM public.suppressed_emails WHERE lower(email) = ANY(v_emails);
  DELETE FROM public.soporte_acceso WHERE lower(email) = ANY(v_emails);
  DELETE FROM public.perfiles WHERE id = ANY(v_ids);
  DELETE FROM auth.users WHERE id = ANY(v_ids);
END $$;