import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { formatCOP } from '@/data/planes';
import { FeatureTooltip } from '@/components/FeatureTooltip';

const FEATURES = [
  { label: 'Diagnósticos organizacionales', key: 'diag_org' },
  { label: 'Diagnósticos individuales', key: 'diag_ind' },
  { label: 'Radar de madurez organizacional', key: 'radar' },
  { label: 'Dashboard por área', key: 'dashboard_area' },
  { label: 'Benchmarking sectorial', key: 'benchmarking' },
  { label: 'Reportes exportables (PDF/PPT)', key: 'reportes' },
  { label: 'Seguimiento post-formación', key: 'seguimiento' },
];

const PLANS = [
  {
    id: 'free', nombre: 'Free', popular: false,
    precio_mes: 0, precio_anual: 0, precio_mes_anual: 0,
    features: { diag_org: 'Ilimitados', diag_ind: '10 en total', radar: true, dashboard_area: false, benchmarking: false, reportes: false, seguimiento: false },
    cta: 'Empezar gratis',
  },
  {
    id: 'starter', nombre: 'Starter', popular: false,
    precio_mes: 189000, precio_anual: 1814000, precio_mes_anual: 151000,
    features: { diag_org: 'Ilimitados', diag_ind: '50/año', radar: true, dashboard_area: true, benchmarking: false, reportes: false, seguimiento: false },
    cta: 'Empezar',
  },
  {
    id: 'growth', nombre: 'Growth', popular: true,
    precio_mes: 449000, precio_anual: 4310000, precio_mes_anual: 359000,
    features: { diag_org: 'Ilimitados', diag_ind: '200/año', radar: true, dashboard_area: true, benchmarking: true, reportes: true, seguimiento: false },
    cta: 'Empezar',
  },
  {
    id: 'scale', nombre: 'Scale', popular: false,
    precio_mes: 890000, precio_anual: 8544000, precio_mes_anual: 712000,
    features: { diag_org: 'Ilimitados', diag_ind: '500/año', radar: true, dashboard_area: true, benchmarking: true, reportes: true, seguimiento: true },
    cta: 'Empezar',
  },
];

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
      <div className="text-xs text-muted-foreground mt-1">o {formatCOP(plan.precio_mes_anual)}/mes en plan anual</div>
    </div>
  );
}

function FeatureValue({ value }: { value: string | boolean }) {
  if (typeof value === 'string') return <span className="text-foreground text-sm">{value}</span>;
  if (value) return <span className="text-green-400">✓</span>;
  return <span className="text-muted-foreground/40">—</span>;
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

      {/* Desktop table */}
      <div className="hidden md:block overflow-visible">
        <table className="w-full border-separate border-spacing-0">
          <thead>
            <tr>
              <th className="text-left py-4 pr-4 w-[220px]" />
              {PLANS.map(p => (
                <th key={p.id} className="text-center px-4 py-4 min-w-[180px] relative overflow-visible">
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
                  <div className={`rounded-t-lg py-4 ${p.popular ? 'bg-primary/10 border border-primary/30 border-b-0 mt-5' : ''}`}>
                    <div className="font-heading text-lg font-bold text-foreground">{p.nombre}</div>
                    <div className="mt-2">
                      <PriceDisplay plan={p} annual={annual} />
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {FEATURES.map((f, i) => (
              <tr key={f.key} className={i % 2 === 0 ? 'bg-card/30' : ''}>
                <td className="py-3 pr-4 text-sm text-muted-foreground whitespace-nowrap">{f.label}<FeatureTooltip featureKey={f.key} /></td>
                {PLANS.map(p => (
                  <td key={p.id} className={`text-center py-3 px-4 ${p.popular ? 'bg-primary/5 border-x border-primary/30' : ''}`}>
                    <FeatureValue value={(p.features as any)[f.key]} />
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <td />
              {PLANS.map(p => (
                <td key={p.id} className={`text-center py-4 px-4 ${p.popular ? 'bg-primary/5 border-x border-b border-primary/30 rounded-b-lg' : ''}`}>
                  <Button
                    variant={p.id === 'free' ? 'outline' : 'default'}
                    size="sm"
                    className="w-full"
                    onClick={() => p.id === 'free' ? navigate('/diagnostico') : navigate('/registro')}
                  >
                    {p.cta}
                  </Button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-4">
        {PLANS.map(p => (
          <div key={p.id} className={`rounded-lg border p-5 relative overflow-visible ${p.popular ? 'border-primary bg-primary/5 mt-5' : 'border-border bg-card'}`}>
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
                }}
              >
                Más popular
              </span>
            )}
            <div className="flex items-start justify-between mb-4">
              <h3 className="font-heading text-lg font-bold text-foreground">{p.nombre}</h3>
              <div className="text-right">
                <PriceDisplay plan={p} annual={annual} />
              </div>
            </div>
            <ul className="space-y-2 mb-4">
              {FEATURES.map(f => {
                const val = (p.features as any)[f.key];
                if (val === false) return null;
                return (
                  <li key={f.key} className="flex items-center gap-2 text-sm text-foreground/80">
                    <span className="text-green-400 text-xs">✓</span>
                    {f.label}{typeof val === 'string' ? `: ${val}` : ''}<FeatureTooltip featureKey={f.key} />
                  </li>
                );
              })}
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
