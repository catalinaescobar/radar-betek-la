
CREATE TABLE public.eventos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo text NOT NULL,
  empresa_id uuid REFERENCES public.empresas(id) ON DELETE SET NULL,
  perfil_id uuid REFERENCES public.perfiles(id) ON DELETE SET NULL,
  metadata jsonb DEFAULT '{}',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.eventos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert eventos" ON public.eventos FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Admin can view empresa eventos" ON public.eventos FOR SELECT TO authenticated USING (
  empresa_id IN (SELECT perfiles.empresa_id FROM perfiles WHERE perfiles.id = auth.uid())
  AND public.has_role(auth.uid(), 'admin_empresa')
);

CREATE INDEX idx_eventos_empresa ON public.eventos(empresa_id);
CREATE INDEX idx_eventos_tipo ON public.eventos(tipo);
