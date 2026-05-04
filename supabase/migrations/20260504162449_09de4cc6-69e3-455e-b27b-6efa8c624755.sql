CREATE TABLE public.leads_chatbot (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL,
  email text NOT NULL,
  resumen text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.leads_chatbot ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert lead chatbot"
ON public.leads_chatbot FOR INSERT
TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Admin betek can view leads_chatbot"
ON public.leads_chatbot FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin_betek'::public.app_role));