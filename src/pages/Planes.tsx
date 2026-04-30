import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { UserMenu } from '@/components/UserMenu';
import { Logo } from '@/components/Logo';
import { MainNav } from '@/components/MainNav';
import { AppFooter } from '@/components/AppFooter';
import { getPlan } from '@/data/planes';
import type { User } from '@supabase/supabase-js';

const WA_EVAL_URL =
  'https://wa.me/573003038108?text=' +
  encodeURIComponent('Hola BeTek, me interesa la Evaluación Estratégica de BeTek Radar IA (pago único).');

const WA_ENTERPRISE_URL =
  'https://wa.me/573003038108?text=' +
  encodeURIComponent('Hola BeTek, mi organización tiene más de 30 colaboradores y quiero una propuesta a la medida.');

const WA_PROFUNDO_URL =
  'https://wa.me/573003038108?text=' +
  encodeURIComponent('Hola BeTek, quiero más información sobre el Diagnóstico Profundo de AI Fluency para mi equipo.');

export default function PlanesPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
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
      {/* Header */}
      <header className="border-b border-border px-6 py-4 sticky top-0 z-50 bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Logo size="md" linkTo="/" />
          <MainNav active="planes" planesHref="/planes" />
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

      <main className="flex-1 max-w-5xl mx-auto px-6 py-12 md:py-16 space-y-14 w-full">
        {/* Encabezado */}
        <div className="text-center max-w-3xl mx-auto">
          <h1 className="font-heading text-3xl md:text-4xl font-extrabold text-foreground mb-4">
            Servicios
          </h1>
          <p className="text-muted-foreground text-lg leading-relaxed">
            Acompañamos a organizaciones y equipos en su transformación hacia una cultura de uso estratégico de la IA.
          </p>
        </div>

        {/* Sección 1 — Gratuito */}
        <section className="rounded-xl border border-border bg-card p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
            <div className="flex-1 space-y-4">
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider bg-muted text-muted-foreground px-3 py-1 rounded-full">
                Para personas y organizaciones
              </span>
              <h2 className="font-heading text-2xl font-bold text-foreground">Gratuito</h2>
              <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm text-foreground/85 pt-2">
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Diagnóstico organizacional completo (6 dimensiones), ilimitados</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Hasta 100 colaboradores vinculados con el diagnóstico individual</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Panel de Alineación Org-Equipo</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Resultados por correo</li>
                <li className="flex items-start gap-2 sm:col-span-2"><span className="text-green-400 mt-0.5">✓</span> Sin tarjeta, sin registro obligatorio</li>
              </ul>
            </div>
            <div className="md:text-right space-y-3 md:min-w-[220px]">
              <div>
                <div className="text-3xl font-extrabold text-foreground">Gratis</div>
                <div className="text-xs text-muted-foreground">Siempre</div>
              </div>
              <Button onClick={() => navigate('/diagnostico-individual')} className="w-full md:w-auto bg-primary text-primary-foreground hover:bg-primary/90">
                Hacer mi diagnóstico_
              </Button>
            </div>
          </div>
        </section>

        {/* Sección 2 — Evaluación Estratégica */}
        <section className="rounded-xl border-2 border-accent/40 bg-gradient-to-br from-accent/5 to-primary/5 p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
            <div className="flex-1 space-y-4">
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider bg-accent/20 text-accent px-3 py-1 rounded-full">
                Pago único · Sin suscripción
              </span>
              <h2 className="font-heading text-2xl font-bold text-foreground">Evaluación Estratégica</h2>
              <p className="text-muted-foreground leading-relaxed">
                Todo lo que incluye el diagnóstico gratuito, más el criterio humano para convertir los datos en acción.
              </p>
              <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm text-foreground/85 pt-2">
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Diagnósticos organizacionales ilimitados</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Hasta 30 diagnósticos individuales con análisis por áreas de trabajo</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Panel de Alineación Org-Equipo</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Sesión de orientación sobre la plataforma antes de empezar</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Taller con el equipo para interpretar resultados y construir el plan</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Análisis experto de tus resultados por un consultor BeTek</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Plan de acción personalizado según tus brechas y contexto</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Reporte ejecutivo PDF — construido con criterio, no generado automáticamente</li>
                <li className="flex items-start gap-2 sm:col-span-2"><span className="text-green-400 mt-0.5">✓</span> 1 sesión de trabajo con tu equipo directivo</li>
              </ul>
            </div>
            <div className="md:text-right space-y-3 md:min-w-[220px]">
              <div>
                <div className="text-3xl font-extrabold text-accent">$1.500.000</div>
                <div className="text-xs text-muted-foreground">Pago único</div>
              </div>
              <Button onClick={() => window.open(WA_EVAL_URL, '_blank')} className="w-full md:w-auto">
                Solicitar Evaluación Estratégica_
              </Button>
            </div>
          </div>
        </section>

        {/* Sección 3 — Diagnóstico Profundo de AI Fluency */}
        <section className="rounded-xl border-2 border-primary/40 bg-gradient-to-br from-primary/5 to-accent/5 p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
            <div className="flex-1 space-y-4">
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full" style={{ background: 'hsl(var(--primary) / 0.2)', color: 'hsl(var(--primary))' }}>
                Pago único · Hasta 30 personas
              </span>
              <h2 className="font-heading text-2xl font-bold text-foreground">Diagnóstico Profundo de AI Fluency</h2>
              <p className="text-muted-foreground leading-relaxed">
                Mide la capacidad real de cada persona para trabajar con IA — no lo que creen que saben, sino lo que demuestran en situaciones reales.
                Incluye 36 preguntas, escenarios prácticos con opciones calificadas, y 4 pruebas abiertas evaluadas. El resultado muestra el score por dimensión
                (Delegación, Descripción, Discernimiento, Diligencia) y el gap entre autopercepción y desempeño real — el indicador más valioso para intervenciones de formación.
              </p>
              <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm text-foreground/85 pt-2">
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Diagnóstico individual para hasta 30 colaboradores</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Score global y por las 4 dimensiones de AI Fluency</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Análisis de brecha: quién sobreestima vs. subestima su competencia real</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Mapa de brechas del equipo para priorizar formación</li>
                <li className="flex items-start gap-2 sm:col-span-2"><span className="text-green-400 mt-0.5">✓</span> Sesión de presentación de resultados con el equipo directivo</li>
              </ul>
            </div>
            <div className="md:text-right space-y-3 md:min-w-[220px]">
              <div>
                <div className="text-3xl font-extrabold text-primary">$6.000.000</div>
                <div className="text-xs text-muted-foreground">+ IVA · Pago único</div>
              </div>
              <Button onClick={() => window.open(WA_PROFUNDO_URL, '_blank')} className="w-full md:w-auto">
                Solicitar diagnóstico_
              </Button>
            </div>
          </div>
        </section>

        {/* Sección 4 — Organizaciones grandes */}
        <section className="rounded-xl border border-border bg-card/50 p-6 md:p-8 text-center">
          <h2 className="font-heading text-xl font-bold text-foreground mb-3">
            ¿Más de 30 colaboradores?
          </h2>
          <p className="text-muted-foreground mb-6 max-w-2xl mx-auto leading-relaxed">
            Para equipos más grandes diseñamos una propuesta a la medida: más diagnósticos,
            más sesiones de consultoría y un plan de formación ajustado a tus resultados.
          </p>
          <Button variant="outline" onClick={() => window.open(WA_ENTERPRISE_URL, '_blank')}>
            Contáctanos_
          </Button>
        </section>
      </main>

      <AppFooter />
    </div>
  );
}
