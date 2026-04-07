
-- 1. Drop the insecure INSERT policy
DROP POLICY IF EXISTS "System can insert roles" ON user_roles;

-- 2. Create a secure function for role assignment (only admin_empresa allowed)
CREATE OR REPLACE FUNCTION public.assign_admin_empresa_role()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only allow assigning admin_empresa to the calling user
  -- Never allows admin_betek assignment
  INSERT INTO public.user_roles (user_id, role)
  VALUES (auth.uid(), 'admin_empresa')
  ON CONFLICT (user_id, role) DO NOTHING;
END;
$$;
