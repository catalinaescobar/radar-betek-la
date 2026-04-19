
-- 1) Restrict empresas INSERT to authenticated only and force plan='free' on insert
DROP POLICY IF EXISTS "Anyone can insert empresa" ON public.empresas;

CREATE POLICY "Authenticated can insert empresa"
ON public.empresas
FOR INSERT
TO authenticated
WITH CHECK (plan IS NULL OR plan = 'free');

-- 2) Restrict diagnosticos_org SELECT to admin_empresa only
DROP POLICY IF EXISTS "View own empresa diagnosticos org" ON public.diagnosticos_org;

CREATE POLICY "Admin can view empresa diagnosticos org"
ON public.diagnosticos_org
FOR SELECT
TO authenticated
USING (
  empresa_id = public.get_my_empresa_id()
  AND public.has_role(auth.uid(), 'admin_empresa'::public.app_role)
);
