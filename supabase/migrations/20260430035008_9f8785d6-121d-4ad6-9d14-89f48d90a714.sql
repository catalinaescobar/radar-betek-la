-- 1) Migrate any non-free plans to free
UPDATE public.empresas SET plan = 'free' WHERE plan IS DISTINCT FROM 'free';

-- 2) Replace quota function with flat 100-collaborator limit
CREATE OR REPLACE FUNCTION public.enforce_invitacion_quota()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_limit constant int := 100;
  v_used int;
BEGIN
  IF NEW.empresa_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT COUNT(*) INTO v_used
  FROM public.invitaciones
  WHERE empresa_id = NEW.empresa_id;

  IF v_used >= v_limit THEN
    RAISE EXCEPTION 'Tu empresa alcanzó el límite de 100 colaboradores. Para equipos más grandes, escríbenos por WhatsApp.';
  END IF;

  RETURN NEW;
END;
$function$;