import { useNavigate } from 'react-router-dom';
import { AppFooter } from '@/components/AppFooter';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/Logo';

import { UserMenu } from '@/components/UserMenu';
import { MainNav } from '@/components/MainNav';
import { RadarMatrixIllustration } from '@/components/RadarMatrixIllustration';
import { getPlan } from '@/data/planes';
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { trackGA } from '@/lib/gtag';
import type { User } from '@supabase/supabase-js';

const FAQ_ITEMS = [
  {
    q: '¿El diagnóstico organizacional siempre es gratis?',
    a: 'Sí, sin límite de veces. Puedes rediagnosticar tu empresa cada vez que quieras y comparar la evolución.',
  },
  {
    q: '¿Cuántos colaboradores puedo invitar al diagnóstico individual?',
    a: 'El diagnóstico individual es gratuito para hasta 100 colaboradores por empresa. El diagnóstico organizacional no tiene límite.',
  },
  {
    q: '¿Los colaboradores necesitan crear una cuenta?',
    a: 'No es obligatorio. Pueden completar el diagnóstico individual con solo un link. Si quieren guardar su historial personal, pueden crear una cuenta gratuita.',
  },
];

const PERSONAS = [
  {
    icon: '👔',
    title: 'Para el liderazgo',
    items: [
      'Visibilidad de la madurez digital de tu organización en 6 dimensiones',
      'Benchmark vs el sector',
      'Reporte ejecutivo para presentar a junta directiva',
      'Decisiones de inversión en formación basadas en datos, no en intuición',
    ],
  },
  {
    icon: '🧑‍💼',
    title: 'Para talento humano',
    items: [
      'Brechas de habilidades por área antes de diseñar el plan de formación',
      'Invita colaboradores con un link — ellos completan en 5 minutos',
      'Mide el impacto real de los programas con rediagnósticos',
      'Plan de formación recomendado con programas BeTek y cotización',
    ],
  },
  {
    icon: '💻',
    title: 'Para el colaborador',
    items: [
      'Conoce tu perfil de habilidades digitales según tu rol específico',
      'Recibe recomendaciones de formación personalizadas para tu carrera',
      'Guarda tu historial y observa cómo creces en el tiempo',
      'Gratis — no necesitas que tu empresa tenga cuenta pagada',
    ],
  },
];

const NIVELES_IND = [
  { emoji: '🔴', nombre: 'Novato' },
  { emoji: '🟡', nombre: 'Explorador' },
  { emoji: '🔵', nombre: 'Usuario efectivo' },
  { emoji: '🟣', nombre: 'Colaborador avanzado' },
  { emoji: '🟢', nombre: 'Referente' },
];

export default function Index() {
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [userName, setUserName] = useState<string>('');
  const [videoOpen, setVideoOpen] = useState(false);
  const [totalDiagnosticos, setTotalDiagnosticos] = useState<number | null>(null);

  const [userEmail, setUserEmail] = useState('');
  const [empresaInfo, setEmpresaInfo] = useState({ nombre: '', planNombre: '', planSlug: '' });

  useEffect(() => {
    const seen = localStorage.getItem('betek_video_seen');
    if (!seen) {
      const t = setTimeout(() => setVideoOpen(true), 1200);
      return () => clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    (supabase.rpc as any)('get_total_diagnosticos_publico')
      .then(({ data, error }: any) => {
        if (!error && typeof data === 'number' && data >= 10) {
          setTotalDiagnosticos(Math.floor(data / 10) * 10);
        }
      });
  }, []);

  const handleCloseVideo = () => {
    setVideoOpen(false);
    localStorage.setItem('betek_video_seen', '1');
  };




  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      trackGA('radar_landing_view', {
        fuente_url: document.referrer || 'direct',
        utm_source: params.get('utm_source') || '',
        utm_medium: params.get('utm_medium') || '',
        utm_campaign: params.get('utm_campaign') || '',
      });
    } catch { /* ignore */ }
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

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border px-6 py-4 sticky top-0 z-50 bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Logo size="md" linkTo="/" />
          <MainNav planesHref="#planes" />
          <div className="flex items-center gap-3">
            {user ? (
              <UserMenu userName={userName} userEmail={userEmail} empresaNombre={empresaInfo.nombre} planNombre={empresaInfo.planNombre} planSlug={empresaInfo.planSlug} />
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

      {/* S1 — Hero */}
      <section className="relative flex items-center justify-center px-6 pt-16 pb-12 md:pt-24 md:pb-14 bg-stars overflow-hidden">
        {/* Decorative isotipo */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden" aria-hidden="true">
          <span className="text-[280px] md:text-[400px] font-heading font-extrabold text-primary/[0.04] leading-none whitespace-nowrap">{'>*<'}</span>
        </div>

        <div className="max-w-3xl text-center relative z-10">
          <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-1.5 mb-6">
            <span className="text-primary text-xs">✦</span>
            <span className="text-xs font-medium text-foreground/80">BeTek Radar IA · Diagnóstico de Preparación para la IA</span>
          </div>

          <h1 className="font-heading text-4xl md:text-5xl lg:text-[3.4rem] font-extrabold text-foreground leading-[1.1] mb-5">
            ¿Está tu organización lista
            <br className="hidden md:block" />
            para trabajar con IA?
          </h1>

          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
            BeTek Radar IA diagnostica la preparación real de tu empresa
            y de cada colaborador para adoptar inteligencia artificial —
            y te dice exactamente dónde invertir para no quedarte atrás.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-6">
            <Button size="lg" onClick={() => navigate('/diagnostico')} className="px-8">
              Diagnosticar mi organización — Gratis
            </Button>
            <Button variant="outline" size="lg" onClick={() => navigate('/diagnostico-individual')}>
              ¿Cuál es tu nivel de IA? → Descúbrelo gratis
            </Button>
          </div>

          {/* Niveles individuales */}
          <div className="mb-6 mt-2">
            <p className="text-xs text-muted-foreground mb-2">¿En cuál de estos niveles estás tú?</p>
            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-foreground/75">
              {NIVELES_IND.map((n, i) => (
                <span key={n.nombre} className="inline-flex items-center gap-1.5">
                  <span>{n.emoji}</span>
                  <span>{n.nombre}</span>
                  {i < NIVELES_IND.length - 1 && <span className="text-muted-foreground/50 mx-1.5 hidden sm:inline">·</span>}
                </span>
              ))}
            </div>
          </div>

          {totalDiagnosticos !== null && (
            <p className="text-xs text-muted-foreground mb-4 inline-flex items-center gap-1.5">
              <span>✓</span>
              <span>Más de {totalDiagnosticos}+ profesionales ya midieron su preparación para la IA</span>
            </p>
          )}

          <p className="text-xs text-muted-foreground">
            El diagnóstico organizacional es siempre gratuito.
            <br />
            El diagnóstico individual es gratuito para hasta 100 colaboradores.
          </p>
        </div>
      </section>

      {/* S2 — Así se ve tu resultado */}
      <section className="px-6 py-12 md:py-14 bg-card">
        <div className="max-w-6xl mx-auto">
          <h2 className="font-heading text-2xl md:text-3xl font-extrabold text-foreground text-center mb-3">
            Así se ve tu resultado
          </h2>
          <p className="text-muted-foreground text-center mb-10 max-w-2xl mx-auto text-sm leading-relaxed">
            El diagnóstico organizacional mide la percepción estratégica.
            El individual mide las habilidades reales de cada persona.
            Juntos revelan la brecha más importante que ninguna encuesta detecta.
          </p>

          <div className="grid lg:grid-cols-[1.4fr_1fr] gap-8 items-start mb-10">
            <div>
              <RadarMatrixIllustration />
            </div>

            {/* Demo individual result card */}
            <div className="rounded-2xl bg-background border border-border p-6 relative">
              <span className="absolute top-3 right-3 text-[10px] uppercase tracking-wider text-muted-foreground bg-muted/40 px-2 py-0.5 rounded">Ejemplo</span>
              <p className="text-xs text-muted-foreground mb-4">Tu resultado · Ejemplo</p>

              {/* Score ring */}
              <div className="flex justify-center mb-4">
                <div className="relative w-32 h-32">
                  <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                    <circle cx="60" cy="60" r="52" fill="none" stroke="hsl(var(--muted))" strokeWidth="10" />
                    <circle
                      cx="60" cy="60" r="52" fill="none"
                      stroke="#7C3AED" strokeWidth="10" strokeLinecap="round"
                      strokeDasharray={`${(87 / 100) * (2 * Math.PI * 52)} ${2 * Math.PI * 52}`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-heading text-3xl font-extrabold text-foreground leading-none">87</span>
                    <span className="text-xs text-muted-foreground mt-0.5">/100</span>
                  </div>
                </div>
              </div>

              <div className="text-center mb-5">
                <p className="font-bold text-foreground" style={{ color: '#7C3AED' }}>🟣 Colaborador avanzado</p>
                <p className="text-xs text-muted-foreground mt-1">Trabajas con IA de forma estratégica</p>
              </div>

              <div className="rounded-lg border border-border p-3 mb-5 bg-card/40">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2">Radar · 4 competencias</p>
                {[
                  { label: 'Delegación', score: 91 },
                  { label: 'Descripción', score: 82 },
                  { label: 'Discernimiento', score: 79 },
                  { label: 'Diligencia', score: 85 },
                ].map(c => (
                  <div key={c.label} className="flex items-center gap-2 text-xs mb-1.5 last:mb-0">
                    <span className="w-24 text-foreground/80">{c.label}</span>
                    <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${c.score}%`, backgroundColor: '#7C3AED' }} />
                    </div>
                    <span className="w-7 text-right text-foreground/70 tabular-nums">{c.score}</span>
                  </div>
                ))}
              </div>

              <Button className="w-full" variant="secondary" onClick={() => navigate('/diagnostico-individual')}>
                Descubrir mi nivel — Gratis
              </Button>
            </div>
          </div>



          <div className="grid md:grid-cols-2 gap-6">
            {/* Org card */}
            <div className="rounded-lg bg-background border border-border p-6 card-accent-top">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-2xl">🏢</span>
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Para líderes y RRHH</span>
              </div>
              <h3 className="font-heading text-xl font-bold text-foreground mb-1">Diagnóstico de Preparación para la IA</h3>
              <p className="text-sm text-muted-foreground mb-4">24 preguntas · ~10 minutos · Basado en modelos de Deloitte, McKinsey, Gartner e IDC</p>
              <p className="text-sm text-foreground/70 mb-2 font-medium">Mide 6 dimensiones estratégicas:</p>
              <ul className="grid grid-cols-2 gap-1 text-sm text-foreground/70 mb-4">
                <li>🤖 IA en Operación</li>
                <li>🎯 Liderazgo para la IA</li>
                <li>🧬 Cultura de Adopción de IA</li>
                <li>📊 Datos como base de la IA</li>
                <li>👥 Talento Preparado para la IA</li>
                <li>🎓 Aprendizaje Continuo en IA</li>
              </ul>
              <p className="text-sm text-foreground/70 mb-1 font-medium">Resultado:</p>
              <ul className="space-y-1 text-sm text-foreground/60 mb-5">
                <li>→ Índice de Preparación para la IA 0-100</li>
                <li>→ Brechas y fortalezas identificadas</li>
                <li>→ Programas BeTek recomendados</li>
                <li>→ Cotizador de inversión</li>
              </ul>
              <p className="text-xs text-green-400 font-medium mb-3">✅ Siempre gratuito</p>
              <Button className="w-full" onClick={() => navigate('/diagnostico')}>Empezar diagnóstico ›</Button>
            </div>

            {/* Individual card */}
            <div className="rounded-lg bg-background border border-border p-6 card-accent-top card-accent-top-secondary">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-2xl">👤</span>
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Para cada colaborador del equipo</span>
              </div>
              <h3 className="font-heading text-xl font-bold text-foreground mb-1">Diagnóstico individual de IA</h3>
              <p className="text-sm text-muted-foreground mb-4">15 preguntas · ~5 minutos · Basado en el AI Fluency Framework de Anthropic</p>
              <p className="text-sm text-foreground/70 mb-2 font-medium">Mide las 4 competencias clave para colaborar con IA:</p>
              <ul className="space-y-1 text-sm text-foreground/70 mb-4">
                <li>🎯 <span className="font-medium">Delegación</span> — qué tareas confiar a la IA</li>
                <li>📝 <span className="font-medium">Descripción</span> — cómo darle instrucciones efectivas</li>
                <li>🔍 <span className="font-medium">Discernimiento</span> — evaluar críticamente sus respuestas</li>
                <li>🛡️ <span className="font-medium">Diligencia</span> — usarla con responsabilidad y ética</li>
              </ul>
              <p className="text-sm text-foreground/70 mb-1 font-medium">Resultado:</p>
              <ul className="space-y-1 text-sm text-foreground/60 mb-5">
                <li>→ Perfil de fluidez con IA en las 4 competencias</li>
                <li>→ Nivel: Novato / Explorador / Usuario efectivo / Colaborador avanzado / Referente</li>
                <li>→ Programas de formación personalizados</li>
              </ul>
              <p className="text-xs text-green-400 font-medium mb-1">✅ Gratis · Sin registro</p>
              <p className="text-xs text-muted-foreground mb-3">💾 Si tu empresa te invita con un link, también puedes guardar tu resultado</p>
              <Button variant="secondary" className="w-full" onClick={() => navigate('/diagnostico-individual')}>Descubrir mi nivel de IA ›</Button>
            </div>
          </div>

          {/* Connection */}
          <div className="text-center mt-8 px-4">
            <p className="text-muted-foreground text-lg mb-1">↓</p>
            <p className="text-sm font-medium text-foreground/70 mb-1">En el dashboard, los resultados se cruzan</p>
            <p className="text-sm text-muted-foreground italic max-w-lg mx-auto">
              "Percepción directiva" vs "Habilidades reales del equipo"
              <br />
              La brecha entre ambos es el insight más valioso.
            </p>
          </div>
        </div>
      </section>

      {/* S3 — Cómo funciona */}
      <section className="px-6 py-16 md:py-20">
        <div className="max-w-4xl mx-auto">
          <h2 className="font-heading text-2xl md:text-3xl font-extrabold text-foreground text-center mb-12">
            Así funciona BeTek Radar IA
          </h2>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                num: '①',
                title: 'Diagnóstica',
                desc: 'El líder completa el diagnóstico organizacional (gratis). El equipo recibe un link para el diagnóstico individual.',
              },
              {
                num: '②',
                title: 'Descubre',
                desc: 'El dashboard cruza ambos resultados: radar de madurez, brechas por área, brecha entre percepción y realidad.',
              },
              {
                num: '③',
                title: 'Actúa',
                desc: 'BeTek recomienda los programas más relevantes para cerrar las brechas detectadas. El cotizador da un estimado de inversión.',
              },
            ].map(step => (
              <div key={step.num} className="text-center">
                <span className="text-4xl mb-3 block">{step.num}</span>
                <h3 className="font-heading text-lg font-bold text-foreground mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>

          <div className="text-center mt-10">
            <button
              onClick={() => setVideoOpen(true)}
              className="inline-flex items-center gap-2 bg-primary/10 hover:bg-primary/20 border border-primary/30 text-primary rounded-full px-6 py-2.5 text-sm font-medium transition-colors"
            >
              ▶ Ver cómo funciona en 2 minutos
            </button>
          </div>

          <div className="max-w-xl mx-auto mt-12 space-y-3">
            <h3 className="font-heading text-xl font-extrabold text-foreground text-center mb-6">
              Preguntas frecuentes
            </h3>
            {FAQ_ITEMS.map((faq, i) => (
              <div key={i} className="rounded-lg border border-border bg-background">
                <button
                  className="w-full text-left px-5 py-4 flex items-center justify-between"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                >
                  <span className="text-sm font-medium text-foreground pr-4">{faq.q}</span>
                  <span className="text-muted-foreground shrink-0">{openFaq === i ? '−' : '+'}</span>
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-4">
                    <p className="text-sm text-muted-foreground leading-relaxed">{faq.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* S4 — Valor por perfil */}
      <section className="px-6 py-16 md:py-20 bg-card">
        <div className="max-w-5xl mx-auto">
          <h2 className="font-heading text-2xl md:text-3xl font-extrabold text-foreground text-center mb-10">
            ¿Qué obtiene cada quien?
          </h2>

          <div className="grid md:grid-cols-3 gap-6">
            {PERSONAS.map(persona => (
              <div key={persona.title} className="rounded-lg bg-background border border-border p-6">
                <span className="text-2xl mb-3 block">{persona.icon}</span>
                <h3 className="font-heading text-lg font-bold text-foreground mb-4">{persona.title}</h3>
                <ul className="space-y-3">
                  {persona.items.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-foreground/80">
                      <span className="text-accent mt-0.5 shrink-0">→</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* S5 — Trabaja con BeTek */}
      <section id="planes" className="px-6 py-16 md:py-20">
        <div className="max-w-5xl mx-auto">
          <h2 className="font-heading text-2xl md:text-3xl font-extrabold text-foreground text-center mb-3">
            El Radar IA es gratuito
          </h2>
          <p className="text-muted-foreground text-center mb-10 max-w-2xl mx-auto">
            Diagnostica tu nivel de fluencia IA — sin costo, sin tarjeta, sin límites. Si quieres ir más lejos, BeTek te acompaña.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-5xl mx-auto">
            {/* Card 1 — Gratuito */}
            <div className="rounded-xl p-6 border border-border bg-card flex flex-col">
              <h3 className="font-heading text-xl font-bold text-foreground mb-1">Gratuito</h3>
              <p className="text-xs text-muted-foreground mb-5">Empieza aquí</p>
              <ul className="space-y-2 mb-6 flex-1 text-sm text-foreground/85">
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Diagnósticos empresariales (6 dimensiones) ilimitados</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Diagnóstico individual para hasta 100 colaboradores</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Panel de Alineación Org-Equipo</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Resultados por correo para la empresa y colaboradores</li>
              </ul>
              <div className="text-accent font-extrabold text-2xl mb-4">Gratis, siempre</div>
              <Button className="w-full" onClick={() => navigate('/diagnostico-individual')}>
                Hacer mi diagnóstico_
              </Button>
            </div>

            {/* Card 2 — Evaluación Estratégica */}
            <div className="rounded-xl p-6 border-2 border-accent/40 bg-gradient-to-br from-accent/5 to-primary/5 flex flex-col">
              <h3 className="font-heading text-xl font-bold text-foreground mb-1">Evaluación Estratégica</h3>
              <p className="text-xs text-muted-foreground mb-5">Todo lo gratuito + un experto que te ayuda a actuar</p>
              <ul className="space-y-2 mb-6 flex-1 text-sm text-foreground/85">
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Consultor BeTek analiza tus resultados contigo</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Taller para construir el plan de acción</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Reporte ejecutivo PDF</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Sesión de formación en la plataforma</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Sesión con tu equipo directivo</li>
              </ul>
              <div className="mb-4">
                <div className="text-accent font-extrabold text-2xl">$1.500.000</div>
                <div className="text-xs text-muted-foreground">+ IVA · Pago único</div>
              </div>
              <Button
                className="w-full"
                onClick={() => window.open('https://wa.me/573003038108?text=' + encodeURIComponent('Hola BeTek, me interesa la Evaluación Estratégica de BeTek Radar IA (pago único).'), '_blank')}
              >
                Solicitar Evaluación Estratégica_
              </Button>
            </div>

            {/* Card 3 — Diagnóstico Profundo */}
            <div className="rounded-xl p-6 border-2 border-primary/40 bg-gradient-to-br from-primary/5 to-accent/5 flex flex-col">
              <h3 className="font-heading text-xl font-bold text-foreground mb-1">Diagnóstico Profundo</h3>
              <p className="text-xs text-muted-foreground mb-5">Todo lo anterior + medición real de lo que tu equipo sabe hacer con IA</p>
              <ul className="space-y-2 mb-6 flex-1 text-sm text-foreground/85">
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Complementa el diagnóstico individual de 12 preguntas con uno de 36 preguntas con escenarios reales y pruebas prácticas sobre el uso cotidiano</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Detecta quién sobreestima o subestima sus competencias</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Hasta 30 personas</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Score por dimensión: Delegación, Descripción, Discernimiento, Diligencia</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Mapa de brechas del equipo para priorizar formación</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Sesión de presentación de resultados</li>
              </ul>
              <div className="mb-4">
                <div className="text-primary font-extrabold text-2xl">$6.000.000</div>
                <div className="text-xs text-muted-foreground">+ IVA · Pago único · Hasta 30 personas</div>
              </div>
              <Button
                className="w-full"
                onClick={() => window.open('https://wa.me/573003038108?text=' + encodeURIComponent('Hola BeTek, quiero más información sobre el Diagnóstico Profundo para mi equipo.'), '_blank')}
              >
                Solicitar diagnóstico_
              </Button>
            </div>
          </div>

          <p className="text-center text-sm text-muted-foreground mt-8">
            ¿Tu organización tiene más de 30 colaboradores? Diseñamos una propuesta a tu medida.{' '}
            <a
              href="https://wa.me/573003038108?text=Hola%20BeTek%2C%20mi%20organizaci%C3%B3n%20tiene%20m%C3%A1s%20de%2030%20colaboradores%20y%20quiero%20una%20propuesta%20a%20la%20medida."
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline-offset-4 hover:underline font-medium"
            >
              Contáctanos
            </a>
          </p>
        </div>
      </section>




      {/* S7 — CTA final */}
      <section className="px-6 py-16 md:py-20 bg-[hsl(260,97%,17%)] relative overflow-hidden bg-stars">
        <div className="max-w-2xl mx-auto text-center relative z-10">
          <h2 className="font-heading text-2xl md:text-3xl font-extrabold text-white mb-4">
            ¿Listo para saber si tu organización está preparada para la IA?
          </h2>
          <p className="text-white/70 mb-8">
            El diagnóstico toma 10 minutos.
            <br />
            El resultado puede cambiar cómo inviertes en formación.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button size="lg" onClick={() => navigate('/diagnostico')} className="px-8">
              Empezar diagnóstico — Gratis
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="border-white/30 text-white hover:bg-white/10"
              onClick={() => window.open('https://wa.me/573003038108?text=' + encodeURIComponent('Hola BeTek, me interesa conocer más sobre BeTek Radar IA para mi empresa.'), '_blank')}
            >
              Hablar con un especialista
            </Button>
          </div>
        </div>
      </section>

      <AppFooter />

      {videoOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4"
          onClick={handleCloseVideo}
        >
          <div
            className="relative w-full max-w-3xl bg-background rounded-xl overflow-hidden shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-border">
              <span className="text-sm font-medium text-foreground">¿Cómo funciona BeTek Radar IA?</span>
              <button
                onClick={handleCloseVideo}
                className="text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Cerrar video"
              >
                ✕
              </button>
            </div>
            <div className="aspect-video w-full">
              <iframe
                src="https://www.youtube.com/embed/tp7UyIG-7lc?autoplay=1"
                title="Cómo funciona BeTek Radar IA"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

