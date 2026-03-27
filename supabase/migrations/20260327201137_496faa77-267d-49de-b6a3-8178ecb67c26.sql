
-- Roles enum
CREATE TYPE public.app_role AS ENUM ('admin_empresa', 'colaborador', 'admin_betek');

-- Empresas
CREATE TABLE public.empresas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  sector TEXT,
  tamano TEXT CHECK (tamano IN ('50-200', '200-1000', '1000-5000', '5000+')),
  plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'starter', 'growth', 'scale', 'enterprise')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.empresas ENABLE ROW LEVEL SECURITY;

-- User roles table (security best practice)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function for role checking
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
$$;

-- Perfiles
CREATE TABLE public.perfiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  empresa_id UUID REFERENCES public.empresas(id),
  nombre TEXT,
  cargo TEXT,
  area TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;

-- Diagnosticos organizacionales
CREATE TABLE public.diagnosticos_org (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id UUID REFERENCES public.empresas(id),
  creado_por UUID REFERENCES public.perfiles(id),
  respuestas JSONB,
  scores JSONB,
  nivel TEXT CHECK (nivel IN ('Emergente', 'En Transición', 'En Desarrollo', 'Avanzado')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.diagnosticos_org ENABLE ROW LEVEL SECURITY;

-- Diagnosticos individuales
CREATE TABLE public.diagnosticos_ind (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id UUID REFERENCES public.empresas(id),
  perfil_id UUID REFERENCES public.perfiles(id),
  area TEXT,
  respuestas JSONB,
  scores JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.diagnosticos_ind ENABLE ROW LEVEL SECURITY;

-- Pulsos intermedios
CREATE TABLE public.pulsos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id UUID REFERENCES public.empresas(id),
  perfil_id UUID REFERENCES public.perfiles(id),
  tipo TEXT CHECK (tipo IN ('organizacional', 'individual')),
  respuestas JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.pulsos ENABLE ROW LEVEL SECURITY;

-- Invitaciones
CREATE TABLE public.invitaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id UUID REFERENCES public.empresas(id),
  email TEXT NOT NULL,
  area TEXT,
  token TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
  usada BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.invitaciones ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Empresas: users can see their own empresa
CREATE POLICY "Users can view own empresa" ON public.empresas
  FOR SELECT TO authenticated
  USING (id IN (SELECT empresa_id FROM public.perfiles WHERE id = auth.uid()));

CREATE POLICY "Anyone can insert empresa" ON public.empresas
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Admin can update empresa" ON public.empresas
  FOR UPDATE TO authenticated
  USING (id IN (SELECT empresa_id FROM public.perfiles WHERE id = auth.uid()) AND public.has_role(auth.uid(), 'admin_empresa'));

-- User roles: users can see their own roles
CREATE POLICY "Users can view own roles" ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "System can insert roles" ON public.user_roles
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Perfiles
CREATE POLICY "Users can view own profile" ON public.perfiles
  FOR SELECT TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Users can insert own profile" ON public.perfiles
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update own profile" ON public.perfiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid());

-- Admin can view all profiles in same empresa
CREATE POLICY "Admin can view empresa profiles" ON public.perfiles
  FOR SELECT TO authenticated
  USING (
    empresa_id IN (SELECT empresa_id FROM public.perfiles WHERE id = auth.uid())
    AND public.has_role(auth.uid(), 'admin_empresa')
  );

-- Diagnosticos org: viewable by empresa members
CREATE POLICY "View own empresa diagnosticos org" ON public.diagnosticos_org
  FOR SELECT TO authenticated
  USING (empresa_id IN (SELECT empresa_id FROM public.perfiles WHERE id = auth.uid()));

CREATE POLICY "Anyone can insert diagnostico org" ON public.diagnosticos_org
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

-- Diagnosticos ind
CREATE POLICY "View own diagnosticos ind" ON public.diagnosticos_ind
  FOR SELECT TO authenticated
  USING (perfil_id = auth.uid() OR (empresa_id IN (SELECT empresa_id FROM public.perfiles WHERE id = auth.uid()) AND public.has_role(auth.uid(), 'admin_empresa')));

CREATE POLICY "Insert own diagnostico ind" ON public.diagnosticos_ind
  FOR INSERT TO authenticated
  WITH CHECK (perfil_id = auth.uid());

-- Pulsos
CREATE POLICY "View own pulsos" ON public.pulsos
  FOR SELECT TO authenticated
  USING (perfil_id = auth.uid());

CREATE POLICY "Insert own pulso" ON public.pulsos
  FOR INSERT TO authenticated
  WITH CHECK (perfil_id = auth.uid());

-- Invitaciones
CREATE POLICY "Admin can manage invitaciones" ON public.invitaciones
  FOR ALL TO authenticated
  USING (empresa_id IN (SELECT empresa_id FROM public.perfiles WHERE id = auth.uid()) AND public.has_role(auth.uid(), 'admin_empresa'));

CREATE POLICY "Anyone can view invitacion by token" ON public.invitaciones
  FOR SELECT TO anon, authenticated
  USING (true);

-- Trigger for auto-creating profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.perfiles (id, nombre)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'nombre', NEW.email));
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
