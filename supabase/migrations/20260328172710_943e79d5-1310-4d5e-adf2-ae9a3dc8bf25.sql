-- Allow admin to delete pending invitations
CREATE POLICY "Admin can delete pending invitaciones"
ON public.invitaciones FOR DELETE
TO authenticated
USING (empresa_id = get_my_empresa_id() AND has_role(auth.uid(), 'admin_empresa'::app_role) AND usada = false);

-- Allow admin to update invitaciones (for reenviar - updating expira_en)
CREATE POLICY "Admin can update invitaciones"
ON public.invitaciones FOR UPDATE
TO authenticated
USING (empresa_id = get_my_empresa_id() AND has_role(auth.uid(), 'admin_empresa'::app_role))
WITH CHECK (empresa_id = get_my_empresa_id() AND has_role(auth.uid(), 'admin_empresa'::app_role));