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
    WHEN 'free' THEN 10
    WHEN 'starter' THEN 50
    WHEN 'growth' THEN 200
    WHEN 'scale' THEN 500
    WHEN 'enterprise' THEN 2147483647
    ELSE 10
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