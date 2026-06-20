CREATE TABLE public.leads_org (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text,
  email text NOT NULL,
  nombre_empresa text,
  cargo text,
  tipo text NOT NULL CHECK (tipo IN ('ia','ciber')),
  score integer,
  nivel text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.leads_org TO service_role;

ALTER TABLE public.leads_org ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins BeTek pueden ver leads org"
  ON public.leads_org
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin_betek'::public.app_role));

CREATE INDEX leads_org_email_idx ON public.leads_org (lower(email));
CREATE INDEX leads_org_tipo_idx ON public.leads_org (tipo);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_leads_org_updated_at
  BEFORE UPDATE ON public.leads_org
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();