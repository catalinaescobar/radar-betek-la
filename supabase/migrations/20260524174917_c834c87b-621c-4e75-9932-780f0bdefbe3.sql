-- Tabla ciber_diagnosticos_org (paralela a diagnosticos_org)
CREATE TABLE public.ciber_diagnosticos_org (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  empresa_id uuid,
  creado_por uuid,
  email_respondiente text,
  nombre_respondiente text,
  respuestas jsonb NOT NULL,
  scores jsonb,
  nivel text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_ciber_diag_org_empresa ON public.ciber_diagnosticos_org(empresa_id);
CREATE INDEX idx_ciber_diag_org_creado_por ON public.ciber_diagnosticos_org(creado_por);

ALTER TABLE public.ciber_diagnosticos_org ENABLE ROW LEVEL SECURITY;

-- INSERT: usuarios autenticados pueden insertar como sí mismos en su empresa o sin empresa
CREATE POLICY "auth inserta ciber diagnostico org"
ON public.ciber_diagnosticos_org
FOR INSERT
TO authenticated
WITH CHECK (
  (creado_por = auth.uid())
  AND ((empresa_id IS NULL) OR (empresa_id = public.get_my_empresa_id()))
);

-- SELECT: admin de empresa ve los de su empresa
CREATE POLICY "Admin empresa can view ciber diagnosticos org"
ON public.ciber_diagnosticos_org
FOR SELECT
TO authenticated
USING (
  (empresa_id = public.get_my_empresa_id())
  AND public.has_role(auth.uid(), 'admin_empresa'::public.app_role)
);

-- SELECT: usuario ve los que creó
CREATE POLICY "Usuario ve sus ciber diagnosticos org"
ON public.ciber_diagnosticos_org
FOR SELECT
TO authenticated
USING (creado_por = auth.uid());

-- ALL: admin betek ve y gestiona todos
CREATE POLICY "Admin betek manages ciber diagnosticos org"
ON public.ciber_diagnosticos_org
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin_betek'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin_betek'::public.app_role));

-- Extender admin_list_empresas con conteo Ciber
DROP FUNCTION IF EXISTS public.admin_list_empresas();

CREATE OR REPLACE FUNCTION public.admin_list_empresas()
 RETURNS TABLE(
   id uuid, nombre text, sector text, tamano text, created_at timestamp with time zone,
   registrado_por_nombre text, registrado_por_email text, registrado_por_whatsapp text,
   tiene_cuenta boolean, colaboradores_count bigint,
   diagnosticos_ind_count bigint, diagnosticos_org_count bigint,
   diagnosticos_ciber_org_count bigint
 )
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin_betek'::public.app_role) THEN
    RAISE EXCEPTION 'Acceso denegado';
  END IF;

  RETURN QUERY
  WITH first_user AS (
    SELECT DISTINCT ON (p.empresa_id)
      p.empresa_id, p.id AS user_id, p.nombre, p.whatsapp, p.created_at
    FROM public.perfiles p
    WHERE p.empresa_id IS NOT NULL
    ORDER BY p.empresa_id, p.created_at ASC
  ),
  latest_anon_diag AS (
    SELECT DISTINCT ON (d.empresa_id)
      d.empresa_id, d.nombre_respondiente, d.email_respondiente, d.created_at
    FROM public.diagnosticos_org d
    WHERE d.empresa_id IS NOT NULL
      AND (d.nombre_respondiente IS NOT NULL OR d.email_respondiente IS NOT NULL)
    ORDER BY d.empresa_id, d.created_at DESC
  ),
  diag_counts AS (
    SELECT empresa_id, COUNT(*) AS c FROM (
      SELECT empresa_id FROM public.diagnosticos_ind
        WHERE empresa_id IS NOT NULL
          AND (completado_en IS NOT NULL OR scores IS NOT NULL)
      UNION ALL
      SELECT empresa_id FROM public.invitaciones
        WHERE empresa_id IS NOT NULL
          AND COALESCE(usada, false) = true
          AND email LIKE 'anonimo+%@diagnostico-publico.local'
    ) s
    GROUP BY empresa_id
  ),
  diag_org_counts AS (
    SELECT empresa_id, COUNT(*) AS c
    FROM public.diagnosticos_org
    WHERE empresa_id IS NOT NULL
    GROUP BY empresa_id
  ),
  ciber_org_counts AS (
    SELECT empresa_id, COUNT(*) AS c
    FROM public.ciber_diagnosticos_org
    WHERE empresa_id IS NOT NULL
    GROUP BY empresa_id
  )
  SELECT
    e.id, e.nombre, e.sector, e.tamano, e.created_at,
    COALESCE(fu.nombre, lad.nombre_respondiente),
    COALESCE(u.email::text, lad.email_respondiente),
    NULLIF(trim(COALESCE(fu.whatsapp, '')), ''),
    (fu.user_id IS NOT NULL),
    COALESCE((SELECT COUNT(*) FROM public.perfiles p2 WHERE p2.empresa_id = e.id), 0),
    COALESCE(dc.c, 0),
    COALESCE(doc.c, 0),
    COALESCE(coc.c, 0)
  FROM public.empresas e
  LEFT JOIN first_user fu ON fu.empresa_id = e.id
  LEFT JOIN auth.users u ON u.id = fu.user_id
  LEFT JOIN latest_anon_diag lad ON lad.empresa_id = e.id AND fu.user_id IS NULL
  LEFT JOIN diag_counts dc ON dc.empresa_id = e.id
  LEFT JOIN diag_org_counts doc ON doc.empresa_id = e.id
  LEFT JOIN ciber_org_counts coc ON coc.empresa_id = e.id
  ORDER BY e.created_at DESC;
END;
$function$;