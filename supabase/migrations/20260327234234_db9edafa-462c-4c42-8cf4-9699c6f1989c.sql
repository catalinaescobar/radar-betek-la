
CREATE TABLE public.referidos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre_colaborador text NOT NULL,
  nombre_empresa text NOT NULL,
  contacto_nombre text,
  contacto_email text NOT NULL,
  contacto_whatsapp text,
  score_colaborador integer,
  nivel_colaborador text,
  tipo_rol text,
  scores_dimensiones jsonb,
  estado text DEFAULT 'pendiente',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.referidos ENABLE ROW LEVEL SECURITY;

-- Anyone can insert a referido (public form, no auth required)
CREATE POLICY "Anyone can insert referido"
  ON public.referidos FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Only admin_betek can view referidos
CREATE POLICY "Admin betek can view referidos"
  ON public.referidos FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin_betek'));

-- Only admin_betek can update referidos (change estado)
CREATE POLICY "Admin betek can update referidos"
  ON public.referidos FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin_betek'));
