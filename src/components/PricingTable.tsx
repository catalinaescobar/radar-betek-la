import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { formatCOP } from '@/data/planes';

type FeatureItem = {
  text: string;
  included?: boolean;
  highlight?: 'newsletter' | 'gap';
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
  cta: string;
}> = [
  {
    id: 'free', nombre: 'Descubrir', popular: false,
    tagline: 'Conoce tu punto de partida sin compromiso',
    precio_mes: 0, precio_anual: 0, precio_mes_anual: 0,
    cta: 'Empezar gratis',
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
    cta: 'Empezar',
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
    cta: 'Empezar',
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
    cta: 'Empezar',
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

function PriceDisplay({ plan, annual }: { plan: typeof PLANS[0]; annual: boolean }) {
  if (plan.id === 'free') return <div className="text-accent font-extrabold text-2xl">Gratis</div>;
  if (annual) {
    return (
      <div>
        <div className="text-accent font-extrabold text-xl">{formatCOP(plan.precio_mes_anual)}<span className="text-sm font-medium text-muted-foreground">/mes</span></div>
        <div className="text-xs text-muted-foreground mt-1">{formatCOP(plan.precio_anual)}/año</div>
      </div>
    );
  }
  return (
    <div>
      <div className="text-accent font-extrabold text-xl">{formatCOP(plan.precio_mes)}<span className="text-sm font-medium text-muted-foreground">/mes</span></div>
      <div className="text-xs text-muted-foreground mt-1">o {formatCOP(plan.precio_mes_anual)}/mes anual</div>
    </div>
  );
}

export function PricingTable() {
  const navigate = useNavigate();
  const [annual, setAnnual] = useState(false);

  return (
    <div className="space-y-8">
      {/* Toggle mensual/anual */}
      <div className="flex items-center justify-center gap-3">
        <span className={`text-sm font-medium ${!annual ? 'text-foreground' : 'text-muted-foreground'}`}>Mensual</span>
        <button
          onClick={() => setAnnual(!annual)}
          className={`relative w-14 h-7 rounded-full transition-colors ${annual ? 'bg-primary' : 'bg-muted'}`}
        >
          <span className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white transition-transform ${annual ? 'translate-x-7' : ''}`} />
        </button>
        <span className={`text-sm font-medium ${annual ? 'text-foreground' : 'text-muted-foreground'}`}>
          Anual <span className="text-accent text-xs font-bold">-20%</span>
        </span>
      </div>

      {/* Grid de planes */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {PLANS.map(p => (
          <div
            key={p.id}
            className={`relative rounded-xl p-5 flex flex-col ${p.popular ? 'border-2 border-primary/60 bg-primary/[0.04] mt-5' : 'border border-border bg-card'}`}
          >
            {p.popular && (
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

            <div className="mb-3">
              <h3 className="font-heading text-xl font-bold text-foreground">{p.nombre}</h3>
              <p className="text-xs text-muted-foreground mt-1 min-h-[32px]">{p.tagline}</p>
            </div>

            <div className="mb-5">
              <PriceDisplay plan={p} annual={annual} />
            </div>

            <ul className="space-y-2 mb-5 flex-1">
              {p.features.map((f, idx) => (
                <FeatureRow key={idx} item={f} />
              ))}
            </ul>

            <Button
              variant={p.id === 'free' ? 'outline' : 'default'}
              className="w-full"
              onClick={() => p.id === 'free' ? navigate('/diagnostico') : navigate('/registro')}
            >
              {p.cta}
            </Button>
          </div>
        ))}
      </div>

      {/* Evaluación Estratégica */}
      <div className="rounded-xl border-2 border-accent/40 bg-gradient-to-br from-accent/5 to-primary/5 p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex-1 space-y-3">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider bg-accent/20 text-accent px-3 py-1 rounded-full">
              Pago único · Sin suscripción
            </span>
            <h3 className="font-heading text-2xl font-bold text-foreground">Evaluación Estratégica</h3>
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
              <div className="text-3xl font-extrabold text-accent">{formatCOP(1500000)}</div>
              <div className="text-xs text-muted-foreground">Pago único</div>
            </div>
            <Button onClick={() => window.open(WA_PILOTO_URL, '_blank')} className="w-full md:w-auto">
              Solicitar proyecto ›
            </Button>
          </div>
        </div>
      </div>

      {/* Enterprise */}
      <div className="rounded-lg border border-border bg-card/50 p-6 text-center">
        <p className="text-muted-foreground text-sm mb-2">
          ¿Más de 500 colaboradores o necesita integración con su CRM?
        </p>
        <h3 className="font-heading text-xl font-bold text-foreground mb-2">Enterprise — precio a convenir</h3>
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
        Precios en COP. IVA no incluido (19%). Planes anuales con 20% de descuento.
        <br />
        Facturación electrónica disponible. Los diagnósticos individuales no usados no se acumulan al siguiente período.
      </p>
    </div>
  );
}
