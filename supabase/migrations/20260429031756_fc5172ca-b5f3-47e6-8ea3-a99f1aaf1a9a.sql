
-- 1. Grant admin role to catalina (existing user)
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin_betek'::public.app_role FROM auth.users
WHERE email = 'catalina.escobar@betek.la'
ON CONFLICT (user_id, role) DO NOTHING;

-- 2. Update handle_new_user to auto-grant admin_betek for the two BeTek staff emails
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.perfiles (id, nombre)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'nombre', NEW.email));

  IF lower(NEW.email) IN ('ingrid.espitia@betek.la', 'catalina.escobar@betek.la') THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin_betek'::public.app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

-- 3. Secure RPC to list empresas with aggregated info, restricted to admin_betek
CREATE OR REPLACE FUNCTION public.admin_list_empresas()
RETURNS TABLE (
  id uuid,
  nombre text,
  sector text,
  tamano text,
  created_at timestamptz,
  registrado_por_nombre text,
  registrado_por_email text,
  colaboradores_count bigint,
  diagnosticos_ind_count bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin_betek'::public.app_role) THEN
    RAISE EXCEPTION 'Acceso denegado';
  END IF;

  RETURN QUERY
  WITH first_user AS (
    SELECT DISTINCT ON (p.empresa_id)
      p.empresa_id, p.id AS user_id, p.nombre, p.created_at
    FROM public.perfiles p
    WHERE p.empresa_id IS NOT NULL
    ORDER BY p.empresa_id, p.created_at ASC
  )
  SELECT
    e.id,
    e.nombre,
    e.sector,
    e.tamano,
    e.created_at,
    fu.nombre AS registrado_por_nombre,
    u.email::text AS registrado_por_email,
    COALESCE((SELECT COUNT(*) FROM public.perfiles p2 WHERE p2.empresa_id = e.id), 0) AS colaboradores_count,
    COALESCE((SELECT COUNT(*) FROM public.diagnosticos_ind d
              WHERE d.empresa_id = e.id
                AND (d.completado_en IS NOT NULL OR d.scores IS NOT NULL)), 0) AS diagnosticos_ind_count
  FROM public.empresas e
  LEFT JOIN first_user fu ON fu.empresa_id = e.id
  LEFT JOIN auth.users u ON u.id = fu.user_id
  ORDER BY e.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_empresas() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_empresas() TO authenticated;
