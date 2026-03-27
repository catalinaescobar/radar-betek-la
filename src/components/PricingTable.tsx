import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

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
    id: 'free', nombre: 'Free', precio: 'Gratis', popular: false,
    features: { diag_org: 'Ilimitados', diag_ind: '10 en total', radar: true, dashboard_area: false, benchmarking: false, reportes: false, seguimiento: false },
    cta: 'Empezar gratis',
  },
  {
    id: 'starter', nombre: 'Starter', precio: 'USD 79/mes', popular: false,
    features: { diag_org: 'Ilimitados', diag_ind: '50/año', radar: true, dashboard_area: true, benchmarking: false, reportes: false, seguimiento: false },
    cta: 'Empezar',
  },
  {
    id: 'growth', nombre: 'Growth', precio: 'USD 179/mes', popular: true,
    features: { diag_org: 'Ilimitados', diag_ind: '200/año', radar: true, dashboard_area: true, benchmarking: true, reportes: true, seguimiento: false },
    cta: 'Empezar',
  },
  {
    id: 'scale', nombre: 'Scale', precio: 'USD 349/mes', popular: false,
    features: { diag_org: 'Ilimitados', diag_ind: '500/año', radar: true, dashboard_area: true, benchmarking: true, reportes: true, seguimiento: true },
    cta: 'Empezar',
  },
];

function FeatureValue({ value }: { value: string | boolean }) {
  if (typeof value === 'string') return <span className="text-foreground text-sm">{value}</span>;
  if (value) return <span className="text-green-400">✓</span>;
  return <span className="text-muted-foreground/40">—</span>;
}

export function PricingTable() {
  const navigate = useNavigate();

  return (
    <div className="space-y-8">
      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full border-separate border-spacing-0">
          <thead>
            <tr>
              <th className="text-left py-4 pr-4 w-[220px]" />
              {PLANS.map(p => (
                <th key={p.id} className={`text-center px-4 py-4 min-w-[160px] ${p.popular ? 'relative' : ''}`}>
                  {p.popular && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                      Más popular
                    </span>
                  )}
                  <div className={`rounded-t-lg py-4 ${p.popular ? 'bg-primary/10 border border-primary/30 border-b-0' : ''}`}>
                    <div className="font-heading text-lg font-bold text-foreground">{p.nombre}</div>
                    <div className="text-accent font-bold text-xl mt-1">{p.precio}</div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {FEATURES.map((f, i) => (
              <tr key={f.key} className={i % 2 === 0 ? 'bg-card/30' : ''}>
                <td className="py-3 pr-4 text-sm text-muted-foreground">{f.label}</td>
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
          <div key={p.id} className={`rounded-lg border p-5 ${p.popular ? 'border-primary bg-primary/5' : 'border-border bg-card'}`}>
            {p.popular && (
              <span className="bg-primary text-primary-foreground text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-3 inline-block">
                Más popular
              </span>
            )}
            <div className="flex items-baseline justify-between mb-4">
              <h3 className="font-heading text-lg font-bold text-foreground">{p.nombre}</h3>
              <span className="text-accent font-bold">{p.precio}</span>
            </div>
            <ul className="space-y-2 mb-4">
              {FEATURES.map(f => {
                const val = (p.features as any)[f.key];
                if (val === false) return null;
                return (
                  <li key={f.key} className="flex items-center gap-2 text-sm text-foreground/80">
                    <span className="text-green-400 text-xs">✓</span>
                    {f.label}{typeof val === 'string' ? `: ${val}` : ''}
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
          onClick={() => window.open('https://wa.me/573005171997?text=Hola%20Ingrid%2C%20me%20interesa%20el%20plan%20Enterprise%20de%20BeTek%20Radar', '_blank')}
        >
          Hablar con un especialista ›
        </Button>
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Precios en USD. Planes anuales disponibles con 20% de descuento.
        <br />
        Los diagnósticos individuales no usados no se acumulan al siguiente período.
      </p>
    </div>
  );
}
