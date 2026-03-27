
ALTER TABLE public.invitaciones ADD COLUMN IF NOT EXISTS nombre text;
ALTER TABLE public.invitaciones ADD COLUMN IF NOT EXISTS cargo text;
ALTER TABLE public.invitaciones ADD COLUMN IF NOT EXISTS expira_en timestamptz DEFAULT (now() + interval '30 days');

-- Allow anon to insert diagnosticos_ind (for token-based flow without auth)
CREATE POLICY "Anon can insert diagnostico ind with token"
  ON public.diagnosticos_ind FOR INSERT
  TO anon
  WITH CHECK (true);
