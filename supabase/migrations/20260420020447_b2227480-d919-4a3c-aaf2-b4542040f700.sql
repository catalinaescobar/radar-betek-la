-- Vincular perfil de Catalina a la empresa BeTek
UPDATE public.perfiles
SET empresa_id = '68155627-83c8-4c1a-87f3-ca819e2af11a',
    cargo = COALESCE(NULLIF(cargo, ''), 'Founder'),
    nombre = COALESCE(NULLIF(nombre, ''), 'Catalina Escobar')
WHERE id = 'cf7bd11f-9d9d-4da2-afb3-079d34e0eb3f';

-- Asignar rol de admin_empresa
INSERT INTO public.user_roles (user_id, role)
VALUES ('cf7bd11f-9d9d-4da2-afb3-079d34e0eb3f', 'admin_empresa'::public.app_role)
ON CONFLICT (user_id, role) DO NOTHING;