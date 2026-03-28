UPDATE public.perfiles SET empresa_id = 'b24e67e1-ce13-415b-8bbe-a62ead7b7194' WHERE id = 'ad8da736-d004-42c3-a552-065532021f66';
INSERT INTO public.user_roles (user_id, role) VALUES ('ad8da736-d004-42c3-a552-065532021f66', 'admin_empresa') ON CONFLICT (user_id, role) DO NOTHING;
UPDATE public.empresas SET dominio_email = 'makaia.org' WHERE id = 'b24e67e1-ce13-415b-8bbe-a62ead7b7194'