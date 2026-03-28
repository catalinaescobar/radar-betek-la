-- Create a security definer function to get the user's empresa_id without triggering RLS
CREATE OR REPLACE FUNCTION public.get_my_empresa_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT empresa_id FROM public.perfiles WHERE id = auth.uid()
$$;

-- Drop the recursive policy
DROP POLICY IF EXISTS "Admin can view empresa profiles" ON public.perfiles;

-- Recreate it using the security definer function
CREATE POLICY "Admin can view empresa profiles"
ON public.perfiles
FOR SELECT
TO authenticated
USING (
  empresa_id = public.get_my_empresa_id()
  AND public.has_role(auth.uid(), 'admin_empresa')
);

-- Also fix empresas SELECT policy that has the same recursion issue
DROP POLICY IF EXISTS "Users can view own empresa" ON public.empresas;
CREATE POLICY "Users can view own empresa"
ON public.empresas
FOR SELECT
TO authenticated
USING (id = public.get_my_empresa_id());

-- Fix empresas UPDATE policy
DROP POLICY IF EXISTS "Admin can update empresa" ON public.empresas;
CREATE POLICY "Admin can update empresa"
ON public.empresas
FOR UPDATE
TO authenticated
USING (
  id = public.get_my_empresa_id()
  AND public.has_role(auth.uid(), 'admin_empresa')
);

-- Fix diagnosticos_org SELECT policy
DROP POLICY IF EXISTS "View own empresa diagnosticos org" ON public.diagnosticos_org;
CREATE POLICY "View own empresa diagnosticos org"
ON public.diagnosticos_org
FOR SELECT
TO authenticated
USING (empresa_id = public.get_my_empresa_id());

-- Fix diagnosticos_ind SELECT policy
DROP POLICY IF EXISTS "View own diagnosticos ind" ON public.diagnosticos_ind;
CREATE POLICY "View own diagnosticos ind"
ON public.diagnosticos_ind
FOR SELECT
TO authenticated
USING (
  perfil_id = auth.uid()
  OR (
    empresa_id = public.get_my_empresa_id()
    AND public.has_role(auth.uid(), 'admin_empresa')
  )
);

-- Fix invitaciones ALL policy
DROP POLICY IF EXISTS "Admin can manage invitaciones" ON public.invitaciones;
CREATE POLICY "Admin can manage invitaciones"
ON public.invitaciones
FOR ALL
TO authenticated
USING (
  empresa_id = public.get_my_empresa_id()
  AND public.has_role(auth.uid(), 'admin_empresa')
);

-- Fix eventos SELECT policy
DROP POLICY IF EXISTS "Admin can view empresa eventos" ON public.eventos;
CREATE POLICY "Admin can view empresa eventos"
ON public.eventos
FOR SELECT
TO authenticated
USING (
  empresa_id = public.get_my_empresa_id()
  AND public.has_role(auth.uid(), 'admin_empresa')
)