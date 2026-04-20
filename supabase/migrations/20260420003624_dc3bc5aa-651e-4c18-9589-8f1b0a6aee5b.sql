-- 1. Fix admin_empresa self-promotion
CREATE OR REPLACE FUNCTION public.assign_admin_empresa_role()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_empresa_id uuid;
  v_existing_admin_count int;
  v_user_already_admin boolean;
BEGIN
  -- Block if caller already has any admin role
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role IN ('admin_empresa', 'admin_betek')
  ) INTO v_user_already_admin;

  IF v_user_already_admin THEN
    RAISE EXCEPTION 'Usuario ya tiene un rol administrativo asignado';
  END IF;

  -- Get caller's empresa
  SELECT empresa_id INTO v_empresa_id
  FROM public.perfiles WHERE id = auth.uid();

  IF v_empresa_id IS NULL THEN
    RAISE EXCEPTION 'El usuario debe pertenecer a una empresa';
  END IF;

  -- Block if empresa already has an admin
  SELECT COUNT(*) INTO v_existing_admin_count
  FROM public.user_roles ur
  JOIN public.perfiles p ON p.id = ur.user_id
  WHERE p.empresa_id = v_empresa_id
    AND ur.role = 'admin_empresa';

  IF v_existing_admin_count > 0 THEN
    RAISE EXCEPTION 'Esta empresa ya tiene un administrador asignado';
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (auth.uid(), 'admin_empresa')
  ON CONFLICT (user_id, role) DO NOTHING;
END;
$function$;

-- 2. Prevent users from changing their own empresa_id
DROP POLICY IF EXISTS "usuario actualiza su propio perfil" ON public.perfiles;

CREATE POLICY "usuario actualiza su propio perfil"
ON public.perfiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (
  id = auth.uid()
  AND empresa_id IS NOT DISTINCT FROM (SELECT empresa_id FROM public.perfiles WHERE id = auth.uid())
);

-- 3. Server-side invitation quota enforcement
CREATE OR REPLACE FUNCTION public.enforce_invitacion_quota()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_plan text;
  v_limit int;
  v_used int;
BEGIN
  IF NEW.empresa_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT plan INTO v_plan FROM public.empresas WHERE id = NEW.empresa_id;

  -- Map plan to diagnostic limits (matches src/data/planes.ts)
  v_limit := CASE COALESCE(v_plan, 'free')
    WHEN 'free' THEN 5
    WHEN 'starter' THEN 25
    WHEN 'growth' THEN 100
    WHEN 'scale' THEN 300
    WHEN 'enterprise' THEN 2147483647
    ELSE 5
  END;

  IF v_limit >= 2147483647 THEN
    RETURN NEW;
  END IF;

  SELECT COUNT(*) INTO v_used
  FROM public.invitaciones
  WHERE empresa_id = NEW.empresa_id;

  IF v_used >= v_limit THEN
    RAISE EXCEPTION 'Cuota de invitaciones del plan alcanzada (% de %)', v_used, v_limit;
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_enforce_invitacion_quota ON public.invitaciones;
CREATE TRIGGER trg_enforce_invitacion_quota
  BEFORE INSERT ON public.invitaciones
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_invitacion_quota();

-- 4. Validate empresa_id on anonymous diagnostic inserts
CREATE OR REPLACE FUNCTION public.empresa_exists(_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT _id IS NULL OR EXISTS (SELECT 1 FROM public.empresas WHERE id = _id);
$function$;

DROP POLICY IF EXISTS "anon insert diagnostico ind sin perfil" ON public.diagnosticos_ind;

CREATE POLICY "anon insert diagnostico ind sin perfil"
ON public.diagnosticos_ind
FOR INSERT
TO anon
WITH CHECK (
  perfil_id IS NULL
  AND public.empresa_exists(empresa_id)
);