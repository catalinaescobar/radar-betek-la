CREATE POLICY "block_client_insert" ON public.leads_individuales
  FOR INSERT TO anon, authenticated
  WITH CHECK (false);

COMMENT ON TABLE public.leads_individuales IS
  'Escritura solo via service_role (Edge Functions). SELECT restringido a admin_betek.';