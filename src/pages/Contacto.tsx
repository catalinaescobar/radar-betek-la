import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { UserMenu } from '@/components/UserMenu';
import { Logo } from '@/components/Logo';
import { MainNav } from '@/components/MainNav';
import { AppFooter } from '@/components/AppFooter';
import { getPlan } from '@/data/planes';
import { Mail, MessageCircle, MapPin, User } from 'lucide-react';
import type { User as SbUser } from '@supabase/supabase-js';

const WA_URL = 'https://wa.me/573003038108';
const ADDRESS = 'Cra 43a # 34 - 155 Oficina 701, Centro Comercial Almacentro, Medellín, Colombia';
const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS)}`;

export default function ContactoPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<SbUser | null>(null);
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [empresaInfo, setEmpresaInfo] = useState({ nombre: '', planNombre: '', planSlug: '' });

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user);
        setUserEmail(session.user.email || '');
        supabase.from('perfiles').select('nombre, empresa_id').eq('id', session.user.id).single()
          .then(({ data }) => {
            setUserName(data?.nombre || session.user.email || '');
            if (data?.empresa_id) {
              supabase.from('empresas').select('nombre, plan').eq('id', data.empresa_id).single()
                .then(({ data: emp }) => {
                  if (emp) {
                    const plan = getPlan(emp.plan || 'free');
                    setEmpresaInfo({ nombre: emp.nombre, planNombre: plan.nombre, planSlug: emp.plan || 'free' });
                  }
                });
            }
          });
      }
    });
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-border px-6 py-4 sticky top-0 z-50 bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Logo size="md" linkTo="/" />
          <MainNav active="contacto" planesHref="/planes" />
          <div className="flex items-center gap-3">
            {user ? (
              <UserMenu
                userName={userName}
                userEmail={userEmail}
                empresaNombre={empresaInfo.nombre}
                planNombre={empresaInfo.planNombre}
                planSlug={empresaInfo.planSlug}
              />
            ) : (
              <>
                <Button variant="ghost" size="sm" onClick={() => navigate('/login')} className="hidden sm:inline-flex">
                  Iniciar sesión
                </Button>
                <Button size="sm" onClick={() => navigate('/diagnostico')}>
                  Empezar gratis
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto px-6 py-12 md:py-16 w-full">
        <div className="text-center mb-10">
          <h1 className="font-heading text-3xl md:text-4xl font-extrabold text-foreground mb-3">
            Habla con BeTek
          </h1>
          <p className="text-muted-foreground text-lg leading-relaxed">
            Estamos aquí para acompañarte en tu proceso de adopción de IA.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 md:p-8 space-y-6">
          <div className="flex items-start gap-4">
            <div className="rounded-full bg-primary/10 p-2.5 mt-0.5">
              <User className="h-5 w-5 text-primary" />
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1">Gerente</div>
              <div className="text-foreground font-medium">Ingrid Espitia</div>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="rounded-full bg-primary/10 p-2.5 mt-0.5">
              <Mail className="h-5 w-5 text-primary" />
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1">Correo</div>
              <a href="mailto:ingrid.espitia@betek.la" className="text-primary hover:underline">
                ingrid.espitia@betek.la
              </a>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="rounded-full bg-primary/10 p-2.5 mt-0.5">
              <MessageCircle className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">WhatsApp</div>
              <Button onClick={() => window.open(WA_URL, '_blank')}>
                Escribir por WhatsApp_
              </Button>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="rounded-full bg-primary/10 p-2.5 mt-0.5">
              <MapPin className="h-5 w-5 text-primary" />
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1">Dirección</div>
              <p className="text-foreground/90 leading-relaxed">{ADDRESS}</p>
              <a
                href={MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline text-sm inline-block mt-1"
              >
                Ver en Google Maps →
              </a>
            </div>
          </div>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
