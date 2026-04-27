import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { UserMenu } from '@/components/UserMenu';
import { Logo } from '@/components/Logo';
import { formatCOP } from '@/data/planes';
import { toast } from 'sonner';
type FeatureItem = {
  text: string;
  included?: boolean; // false => mostrar como "Sin ..."
  highlight?: 'newsletter' | 'gap'; // estilos especiales
};

const PLANS: Array<{
  id: string;
  nombre: string;
  tagline: string;
  popular: boolean;
  precio_mes: number;
  precio_anual: number;
  precio_mes_anual: number;
  features: FeatureItem[];
}> = [
  {
    id: 'free', nombre: 'Descubrir', popular: false,
    tagline: 'Conoce tu punto de partida sin compromiso',
    precio_mes: 0, precio_anual: 0, precio_mes_anual: 0,
    features: [
      { text: '1 diagnóstico organizacional', included: true },
      { text: 'Resultados inmediatos con radar', included: true },
      { text: 'Cursos BeTek recomendados', included: true },
      { text: 'Sin historial ni seguimiento', included: false },
      { text: 'Sin diagnósticos individuales', included: false },
      { text: 'Sin newsletter para el equipo', included: false },
    ],
  },
  {
    id: 'starter', nombre: 'Medir', popular: false,
    tagline: 'Datos continuos para RRHH y liderazgo',
    precio_mes: 189000, precio_anual: 1814000, precio_mes_anual: 151000,
    features: [
      { text: 'Todo lo de Descubrir', included: true },
      { text: 'Diagnósticos organizacionales ilimitados', included: true },
      { text: 'Historial y evolución en el tiempo', included: true },
      { text: '5 diagnósticos individuales / mes', included: true },
      { text: 'Dashboard básico del equipo', included: true },
      { text: '✉ Newsletter mensual para el equipo — tips de IA según su nivel', included: true, highlight: 'newsletter' },
    ],
  },
  {
    id: 'growth', nombre: 'Transformar', popular: true,
    tagline: 'Cierra brechas reales entre dirección y equipo',
    precio_mes: 449000, precio_anual: 4310000, precio_mes_anual: 359000,
    features: [
      { text: 'Todo lo de Medir', included: true },
      { text: '20 diagnósticos individuales / mes', included: true },
      { text: 'Dashboard por área / departamento', included: true },
      { text: 'Benchmarking vs. sector', included: true },
      { text: 'Reportes exportables PDF/PPT', included: true },
      { text: '✉ Newsletter personalizado por dimensión más baja de cada colaborador', included: true, highlight: 'newsletter' },
      { text: '★ Brecha de percepción — dirección vs. realidad del equipo', included: true, highlight: 'gap' },
    ],
  },
  {
    id: 'scale', nombre: 'Liderar', popular: false,
    tagline: 'Sé referente en IA en tu industria',
    precio_mes: 890000, precio_anual: 8544000, precio_mes_anual: 712000,
    features: [
      { text: 'Todo lo de Transformar', included: true },
      { text: '50 diagnósticos individuales / mes', included: true },
      { text: 'Seguimiento post-formación', included: true },
      { text: '1 sesión mensual con consultor BeTek', included: true },
      { text: 'Acceso anticipado a nuevas funciones', included: true },
      { text: '✉ Newsletter + rutas de aprendizaje personalizadas por colaborador', included: true, highlight: 'newsletter' },
    ],
  },
];

const WA_URL = 'https://wa.me/573003038108?text=' + encodeURIComponent('Hola BeTek, me interesa conocer más sobre BeTek Radar IA para mi empresa.');
const WA_PILOTO_URL = 'https://wa.me/573003038108?text=' + encodeURIComponent('Hola BeTek, me interesa la Evaluación Estratégica de BeTek Radar IA (pago único).');

function FeatureRow({ item }: { item: FeatureItem }) {
  if (item.included === false) {
    return (
      <li className="flex items-start gap-2 text-sm text-muted-foreground/70">
        <span className="text-muted-foreground/50 mt-0.5">—</span>
        <span>{item.text}</span>
      </li>
    );
  }
  if (item.highlight === 'gap') {
    return (
      <li className="flex items-start gap-2 text-sm rounded-md px-2 py-1.5 -mx-1 bg-primary/15 border border-primary/30 text-foreground font-semibold">
        <span className="mt-0.5">★</span>
        <span>{item.text.replace(/^★\s*/, '')}</span>
      </li>
    );
  }
  if (item.highlight === 'newsletter') {
    return (
      <li className="flex items-start gap-2 text-sm rounded-md px-2 py-1.5 -mx-1 bg-green-500/10 border border-green-500/30 text-foreground">
        <span className="mt-0.5">✉</span>
        <span>{item.text.replace(/^✉\s*/, '')}</span>
      </li>
    );
  }
  return (
    <li className="flex items-start gap-2 text-sm text-foreground/85">
      <span className="text-green-400 mt-0.5">✓</span>
      <span>{item.text}</span>
    </li>
  );
}

export default function PlanesPage() {
  const navigate = useNavigate();
  const [annual, setAnnual] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [perfil, setPerfil] = useState<any>(null);
  const [empresa, setEmpresa] = useState<any>(null);
  const [usados, setUsados] = useState(0);
  const [limite, setLimite] = useState(10);

  useEffect(() => {
    const load = async () => {
      const { data: { user: u } } = await supabase.auth.getUser();
      if (!u) { navigate('/login'); return; }
      setUser(u);

      const { data: p } = await supabase.from('perfiles').select('*').eq('id', u.id).single();
      setPerfil(p);

      if (p?.empresa_id) {
        const { data: e } = await supabase.from('empresas').select('*').eq('id', p.empresa_id).single();
        setEmpresa(e);

        const plan = e?.plan || 'free';
        const limites: Record<string, number> = { free: 10, starter: 50, growth: 200, scale: 500 };
        setLimite(limites[plan] ?? 10);

        const { count } = await supabase
          .from('diagnosticos_ind')
          .select('*', { count: 'exact', head: true })
          .eq('empresa_id', p.empresa_id);
        setUsados(count ?? 0);
      }
    };
    load();
  }, [navigate]);

  const currentPlan = empresa?.plan || 'free';

  const handleUpgrade = (planId: string) => {
    if (planId === currentPlan) return;
    window.open(WA_URL, '_blank');
    toast.info('Próximamente — escríbenos para activar tu plan');
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="cursor-pointer" onClick={() => navigate('/')}><Logo /></div>
          {perfil && (
            <UserMenu
              userName={perfil.nombre || ''}
              userEmail={user?.email || ''}
              empresaNombre={empresa?.nombre}
              planNombre={currentPlan.charAt(0).toUpperCase() + currentPlan.slice(1)}
              planSlug={currentPlan}
            />
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-10">
        <h1 className="text-2xl font-bold font-heading">Planes y facturación</h1>

        {/* PLAN ACTUAL */}
        <div className="rounded-xl border-2 border-primary bg-primary/5 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold">Plan {currentPlan.charAt(0).toUpperCase() + currentPlan.slice(1)}</h2>
                <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full font-semibold">Tu plan actual</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Diagnósticos individuales: {usados} / {limite} usados
              </p>
              <Progress value={(usados / limite) * 100} className="h-2 w-64" />
              {empresa?.created_at && (
                <p className="text-xs text-muted-foreground">
                  Activo desde {new Date(empresa.created_at).toLocaleDateString('es-CO')}
                </p>
              )}
            </div>
            {currentPlan === 'free' && (
              <Button onClick={() => window.open(WA_URL, '_blank')}>
                Mejorar mi plan ›
              </Button>
            )}
          </div>
        </div>

        {/* TOGGLE */}
        <div className="flex items-center justify-center gap-3">
          <span className={`text-sm font-medium ${!annual ? 'text-foreground' : 'text-muted-foreground'}`}>Mensual</span>
          <button
            onClick={() => setAnnual(!annual)}
            className={`relative w-14 h-7 rounded-full transition-colors ${annual ? 'bg-primary' : 'bg-muted'}`}
          >
            <span className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white transition-transform ${annual ? 'translate-x-7' : ''}`} />
          </button>
          <span className={`text-sm font-medium ${annual ? 'text-foreground' : 'text-muted-foreground'}`}>
            Anual <span className="text-primary text-xs font-bold">-20%</span>
          </span>
        </div>

        {/* GRID DE PLANES */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {PLANS.map(p => {
            const isCurrent = p.id === currentPlan;
            const ringClass = isCurrent
              ? 'border-2 border-primary bg-primary/5'
              : p.popular
                ? 'border-2 border-primary/60 bg-primary/[0.04]'
                : 'border border-border bg-card';
            return (
              <div
                key={p.id}
                className={`relative rounded-xl p-5 flex flex-col ${ringClass} ${(p.popular || isCurrent) ? 'mt-5' : ''}`}
              >
                {p.popular && !isCurrent && (
                  <span
                    className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap uppercase"
                    style={{
                      top: '-14px',
                      background: '#F9B32A',
                      color: '#280384',
                      fontSize: '11px',
                      fontWeight: 800,
                      letterSpacing: '0.08em',
                      padding: '4px 14px',
                      borderRadius: '20px',
                      zIndex: 10,
                    }}
                  >
                    Más popular
                  </span>
                )}
                {isCurrent && (
                  <span
                    className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap uppercase bg-primary text-primary-foreground"
                    style={{
                      top: '-14px',
                      fontSize: '11px',
                      fontWeight: 800,
                      letterSpacing: '0.08em',
                      padding: '4px 14px',
                      borderRadius: '20px',
                      zIndex: 10,
                    }}
                  >
                    Tu plan actual
                  </span>
                )}

                <div className="mb-3">
                  <h3 className="font-heading text-xl font-bold">{p.nombre}</h3>
                  <p className="text-xs text-muted-foreground mt-1 min-h-[32px]">{p.tagline}</p>
                </div>

                <div className="mb-5">
                  {p.id === 'free' ? (
                    <div className="text-primary font-extrabold text-2xl">Gratis</div>
                  ) : annual ? (
                    <div>
                      <div className="text-primary font-extrabold text-xl">
                        {formatCOP(p.precio_mes_anual)}
                        <span className="text-sm font-medium text-muted-foreground">/mes</span>
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">{formatCOP(p.precio_anual)}/año</div>
                    </div>
                  ) : (
                    <div>
                      <div className="text-primary font-extrabold text-xl">
                        {formatCOP(p.precio_mes)}
                        <span className="text-sm font-medium text-muted-foreground">/mes</span>
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">o {formatCOP(p.precio_mes_anual)}/mes anual</div>
                    </div>
                  )}
                </div>

                <ul className="space-y-2 mb-5 flex-1">
                  {p.features.map((f, idx) => (
                    <FeatureRow key={idx} item={f} />
                  ))}
                </ul>

                <Button
                  variant={isCurrent ? 'outline' : 'default'}
                  className="w-full"
                  disabled={isCurrent}
                  onClick={() => handleUpgrade(p.id)}
                >
                  {isCurrent ? 'Plan actual' : 'Elegir este plan ›'}
                </Button>
              </div>
            );
          })}
        </div>

        {/* EVALUACIÓN ESTRATÉGICA */}
        <div className="rounded-xl border-2 border-accent/40 bg-gradient-to-br from-accent/5 to-primary/5 p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="flex-1 space-y-3">
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider bg-accent/20 text-accent px-3 py-1 rounded-full">
                Pago único · Sin suscripción
              </span>
              <h3 className="font-heading text-2xl font-bold">Evaluación Estratégica</h3>
              <p className="text-sm text-muted-foreground">
                Una experiencia completa para evaluar el impacto del Radar IA en tu organización, sin compromiso recurrente.
              </p>
              <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm text-foreground/85 pt-2">
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> 1 diagnóstico organizacional</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Hasta 30 diagnósticos individuales</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> Reporte ejecutivo PDF</li>
                <li className="flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span> 1 sesión de resultados con consultor BeTek</li>
              </ul>
            </div>
            <div className="md:text-right space-y-3 md:min-w-[200px]">
              <div>
                <div className="text-3xl font-extrabold text-primary">{formatCOP(1500000)}</div>
                <div className="text-xs text-muted-foreground">Pago único</div>
              </div>
              <Button onClick={() => window.open(WA_PILOTO_URL, '_blank')} className="w-full md:w-auto">
                Solicitar proyecto ›
              </Button>
            </div>
          </div>
        </div>

        {/* ENTERPRISE */}
        <div className="rounded-lg border border-border bg-card/50 p-6 text-center">
          <p className="text-muted-foreground text-sm mb-2">
            ¿Más de 500 colaboradores o necesita integración con su CRM?
          </p>
          <h3 className="font-heading text-xl font-bold mb-2">Enterprise — precio a convenir</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Diagnósticos ilimitados · Dashboard completo · Diagnóstico personalizado
            <br />
            Integración CRM · Soporte dedicado · SLA garantizado
          </p>
          <Button
            variant="outline"
            onClick={() => window.open('https://wa.me/573003038108?text=' + encodeURIComponent('Hola BeTek, tenemos más de 500 colaboradores y me interesa el plan Enterprise de BeTek Radar IA.'), '_blank')}
          >
            Hablar con un especialista ›
          </Button>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          Precios en COP · IVA no incluido (19%) · Facturación electrónica disponible
        </p>
      </main>
    </div>
  );
}
