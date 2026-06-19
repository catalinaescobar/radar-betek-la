CREATE POLICY "admin_betek_view_diagnosticos_org" ON public.diagnosticos_org
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin_betek'::public.app_role));