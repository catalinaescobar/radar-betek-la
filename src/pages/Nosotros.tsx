import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/Logo';
import { UserMenu } from '@/components/UserMenu';
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getPlan } from '@/data/planes';
import type { User } from '@supabase/supabase-js';

const PROBLEMS = [
  'Las empresas invierten en formación sin saber exactamente qué necesita cada persona',
  'Hay una brecha entre lo que el liderazgo percibe y las habilidades reales del equipo — a veces el equipo sabe más de lo que se cree, y la tecnología no se usa; otras veces sabe menos y nadie lo ve',
  'Los diagnósticos de habilidades son largos, costosos y los resultados llegan tarde',
  'No hay forma sencilla de medir si la formación realmente cambió algo',
];

const SOLUTIONS = [
  'Un diagnóstico de 10 minutos que mide la preparación real de la organización para la IA',
  'Un perfil individual por colaborador según su rol, basado en modelos KSA validados (DigComp 3.0)',
  'Un dashboard que cruza la percepción directiva con las habilidades reales del equipo',
  'Recomendaciones concretas de formación BeTek para cerrar exactamente las brechas detectadas',
];

const PILLARS = [
  {
    title: 'Basada en evidencia',
    text: 'Nuestro diagnóstico está construido sobre frameworks internacionales validados: DigComp 3.0 (Comisión Europea), McKinsey Digital Quotient, Deloitte Digital Maturity e IDC MaturityScape.\n\nNo inventamos las preguntas — las respaldamos con investigación.',
  },
  {
    title: 'Adaptada al rol',
    text: 'No todos en una organización necesitan lo mismo. Nuestro diagnóstico individual se adapta dinámicamente según el rol: líder, perfil técnico u operativo.\n\nLa formación recomendada también — cada persona recibe un plan según su brecha específica.',
  },
  {
    title: 'Con impacto medible',
    text: 'BeTek Radar IA no es una foto fija. Es un sistema de monitoreo continuo: diagnostica, forma, rediagnostica y mide si las habilidades realmente mejoraron.\n\nLo que no se mide, no se desarrolla.',
  },
];

export default function NosotrosPage() {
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
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  const openWhatsApp = () => {
    window.open('https://wa.me/573003038108?text=' + encodeURIComponent('Hola BeTek, me interesa conocer más sobre BeTek Radar IA para mi empresa.'), '_blank');
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border px-6 py-4 sticky top-0 z-50 bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Logo size="md" linkTo="/" />
          <nav className="hidden md:flex items-center gap-6">
            <a href="/nosotros" className="text-sm text-foreground font-medium transition-colors">Nosotros</a>
            <a href="/cursos" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Cursos</a>
            <a href="/#planes" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Planes</a>
          </nav>
          <div className="flex items-center gap-3">
            {user ? (
              <UserMenu userName={userName} userEmail={userEmail} empresaNombre={empresaInfo.nombre} planNombre={empresaInfo.planNombre} planSlug={empresaInfo.planSlug} />
            ) : (
              <>
                <Button variant="ghost" size="sm" onClick={() => navigate('/login')} className="hidden sm:inline-flex">Iniciar sesión</Button>
                <Button size="sm" onClick={() => navigate('/diagnostico')}>Empezar gratis</Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* SECTION 1 — Hero */}
      <section className="relative py-24 px-6 overflow-hidden">
        <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(1px 1px at 20% 30%, hsl(var(--foreground)) 0.5px, transparent 0), radial-gradient(1px 1px at 70% 60%, hsl(var(--foreground)) 0.5px, transparent 0), radial-gradient(1px 1px at 40% 80%, hsl(var(--foreground)) 0.3px, transparent 0)' }} />
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <p className="text-sm font-medium tracking-widest uppercase mb-6" style={{ color: '#F9B32A' }}>
            BeTek by Makaia
          </p>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground leading-tight mb-8">
            Llevamos más de 19 años<br />cerrando brechas digitales<br />en América Latina
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Nacimos con un propósito claro: que la tecnología no sea un privilegio. Hoy acompañamos a organizaciones de todos los sectores a prepararse para la era de la IA — con formación que transforma, no solo capacita.
          </p>
        </div>
      </section>

      {/* SECTION 2 — Nuestra historia */}
      <section className="py-20 px-6">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-extrabold text-foreground mb-10">De Makaia a BeTek</h2>
          <div className="space-y-6 text-muted-foreground leading-relaxed text-lg">
            <p>
              Todo empezó con <a href="https://makaia.org" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2 hover:text-primary/80">Makaia</a>, una organización colombiana fundada en 2006 con la convicción de que la tecnología puede ser un motor de cambio social. Desde Medellín, y durante casi dos décadas, Makaia ha trabajado con empresas, gobiernos y comunidades para democratizar el acceso al conocimiento digital en América Latina y el Caribe.
            </p>
            <p>
              En 2019 nació BeTek con un propósito claro: desarrollar el talento que el futuro del trabajo exige. Desde entonces hemos formado equipos técnicos y no técnicos para que estén preparados — o lideren — la transformación digital de sus organizaciones.
            </p>
            <p>
              Y ahora BeTek Radar IA nace como la respuesta a una pregunta que escuchamos una y otra vez en las empresas con las que trabajamos: <em className="text-foreground">¿cómo sé si mi equipo está realmente preparado para lo que viene?</em>
            </p>
            <p>
              No para la transformación digital en abstracto. Para la inteligencia artificial. Para el futuro del trabajo. Para el cambio concreto que ya está ocurriendo en todos los sectores — en finanzas, en salud, en manufactura, en retail, en gobierno.
            </p>
            <p className="text-foreground font-medium">
              BeTek Radar IA es nuestra respuesta a esa pregunta.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 3 — Problema / Solución */}
      <section className="py-20 px-6 bg-card">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-extrabold text-foreground mb-12 text-center">
            Por qué construimos BeTek Radar IA
          </h2>
          <div className="grid md:grid-cols-2 gap-10">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-6">El problema que vimos</h3>
              <ul className="space-y-5">
                {PROBLEMS.map((p, i) => (
                  <li key={i} className="flex gap-3 text-muted-foreground">
                    <span className="text-destructive text-lg shrink-0 mt-0.5">✕</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-6">Lo que construimos</h3>
              <ul className="space-y-5">
                {SOLUTIONS.map((s, i) => (
                  <li key={i} className="flex gap-3 text-foreground">
                    <span className="text-primary text-lg shrink-0 mt-0.5">✓</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4 — Quiénes confían */}
      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-extrabold text-foreground mb-4">
            Dos décadas construyendo capacidades digitales<br />en América Latina y el Caribe
          </h2>
          <div className="grid md:grid-cols-2 gap-8 mt-14">
            {/* Makaia */}
            <div className="rounded-xl border border-border bg-card p-8 text-left">
              <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-6">Makaia, el grupo al que pertenecemos</p>
              <div className="space-y-4">
                <div><p className="text-3xl font-extrabold text-primary">121.000</p><p className="text-sm text-muted-foreground">personas formadas</p></div>
                <div><p className="text-3xl font-extrabold text-primary">53.000</p><p className="text-sm text-muted-foreground">organizaciones acompañadas</p></div>
                <div><p className="text-3xl font-extrabold text-primary">26</p><p className="text-sm text-muted-foreground">países de América Latina y el Caribe</p></div>
                <p className="text-xs text-muted-foreground pt-2">Desde 2006</p>
              </div>
            </div>
            {/* BeTek */}
            <div className="rounded-xl border border-border bg-card p-8 text-left">
              <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-6">BeTek — formación corporativa</p>
              <div className="space-y-4">
                <div><p className="text-3xl font-extrabold text-primary">+900</p><p className="text-sm text-muted-foreground">personas entrenadas en habilidades digitales y tecnologías emergentes para el mundo corporativo</p></div>
                <p className="text-xs text-muted-foreground pt-2">Desde 2019</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5 — Enfoque de formación */}
      <section className="py-20 px-6 bg-card">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-extrabold text-foreground mb-14 text-center">
            Formación que se mide, no solo se dicta
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {PILLARS.map((p, i) => (
              <div key={i} className="rounded-xl border border-border bg-background p-8">
                <h3 className="text-lg font-bold text-foreground mb-4">{p.title}</h3>
                {p.text.split('\n\n').map((par, j) => (
                  <p key={j} className="text-sm text-muted-foreground leading-relaxed mb-3 last:mb-0">{par}</p>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6 — CTA */}
      <section className="relative py-24 px-6 overflow-hidden" style={{ background: 'hsl(var(--secondary))' }}>
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(1px 1px at 25% 25%, hsl(var(--foreground)) 0.5px, transparent 0), radial-gradient(1px 1px at 75% 50%, hsl(var(--foreground)) 0.5px, transparent 0)' }} />
        <div className="max-w-3xl mx-auto text-center relative z-10">
          <h2 className="text-3xl md:text-4xl font-extrabold text-foreground mb-6">
            ¿Listo para saber dónde está<br />su organización en la era de la IA?
          </h2>
          <p className="text-lg text-foreground/70 mb-10">
            El diagnóstico es gratuito y toma 10 minutos.<br />
            Los resultados pueden cambiar cómo invierte en el talento de su equipo.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              size="lg"
              onClick={() => navigate('/diagnostico')}
              className="bg-white text-primary hover:bg-white/90 font-bold text-base px-8"
            >
              Diagnosticar mi organización — Gratis
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={openWhatsApp}
              className="border-white text-white hover:bg-white/10 font-bold text-base px-8"
            >
              Hablar con un especialista ›
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
