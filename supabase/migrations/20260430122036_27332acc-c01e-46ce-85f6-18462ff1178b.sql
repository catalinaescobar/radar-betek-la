CREATE TABLE public.leads_individuales (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre text NOT NULL,
  email text NOT NULL,
  score integer,
  nivel text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.leads_individuales ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin betek can view leads_individuales"
  ON public.leads_individuales
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin_betek'::public.app_role));

CREATE INDEX idx_leads_individuales_created_at ON public.leads_individuales (created_at DESC);
CREATE INDEX idx_leads_individuales_email ON public.leads_individuales (lower(email));