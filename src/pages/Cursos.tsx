import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/Logo';
import { UserMenu } from '@/components/UserMenu';
import { Slider } from '@/components/ui/slider';
import { PROGRAMAS, LINEAS, calcularCotizacion, formatCOP, type Programa } from '@/data/programas';
import { getPlan } from '@/data/planes';
import { supabase } from '@/integrations/supabase/client';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import type { User } from '@supabase/supabase-js';

const DURACION_LABELS = ['Todas', '4 horas (Básico)', '6 horas (Estándar)', '8 horas (Profundo)'];
const DURACION_VALUES = [0, 4, 6, 8];

export default function CursosPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [empresaInfo, setEmpresaInfo] = useState({ nombre: '', planNombre: '', planSlug: '' });

  // Filters
  const [lineaFilter, setLineaFilter] = useState<string>('Todas');
  const [duracionFilter, setDuracionFilter] = useState<number>(0);
  const [modalidadFilter, setModalidadFilter] = useState<'Virtual' | 'Presencial'>('Virtual');

  // Cotizador
  const [cotizadorOpen, setCotizadorOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [personas, setPersonas] = useState(30);
  const [duracion, setDuracion] = useState<'basico' | 'estandar' | 'profundo'>('estandar');
  const [modalidad, setModalidad] = useState<'virtual' | 'presencial'>('virtual');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user);
        setUserEmail(session.user.email || '');
        supabase.from('perfiles').select('nombre, empresa_id').eq('id', session.user.id).single()
          .then(({ data }) => {
            setUserName(data?.nombre || session.user!.email || '');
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

  const filtered = useMemo(() => {
    return PROGRAMAS.filter(p => {
      if (lineaFilter !== 'Todas' && p.linea !== lineaFilter) return false;
      if (duracionFilter > 0 && !p.duraciones.includes(duracionFilter)) return false;
      return true;
    });
  }, [lineaFilter, duracionFilter]);

  const openCotizador = (programId?: string) => {
    if (programId && !selectedIds.includes(programId)) {
      setSelectedIds(prev => [...prev, programId]);
    }
    setCotizadorOpen(true);
  };

  const toggleProgram = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const cotizaciones = useMemo(() => {
    return selectedIds.map(id => {
      const prog = PROGRAMAS.find(p => p.id === id)!;
      return { programa: prog, ...calcularCotizacion(prog, personas, duracion, modalidad) };
    }).filter(Boolean);
  }, [selectedIds, personas, duracion, modalidad]);

  const totalEstimado = useMemo(() => {
    return cotizaciones.reduce((s, c) => s + c.total, 0);
  }, [cotizaciones]);

  const descuentoTotal = useMemo(() => {
    return cotizaciones.reduce((s, c) => s + c.descuento, 0);
  }, [cotizaciones]);

  const subtotalBruto = useMemo(() => {
    return cotizaciones.reduce((s, c) => s + c.subtotal + c.descuento, 0);
  }, [cotizaciones]);

  const whatsappUrl = useMemo(() => {
    const progs = cotizaciones.map(c => c.programa.nombre).join('\n- ');
    const durLabel = duracion === 'basico' ? '4 horas' : duracion === 'estandar' ? '6 horas' : '8 horas';
    const msg = encodeURIComponent(
      `Hola BeTek, me interesa cotizar los siguientes programas:\n\nProgramas:\n- ${progs}\nPersonas: ${personas}\nDuración: ${durLabel}\nModalidad: ${modalidad}\nTotal estimado: ${formatCOP(totalEstimado)}\n\n¿Pueden enviarme una propuesta formal?`
    );
    return `https://wa.me/573005171997?text=${msg}`;
  }, [cotizaciones, personas, duracion, modalidad, totalEstimado]);

  const Pill = ({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) => (
    <button
      onClick={onClick}
      className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
        active
          ? 'bg-primary text-primary-foreground'
          : 'bg-muted text-muted-foreground hover:text-foreground'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border px-6 py-4 sticky top-0 z-50 bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Logo size="md" linkTo="/" />
          <nav className="hidden md:flex items-center gap-6">
            <a href="/nosotros" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Nosotros</a>
            <a href="/cursos" className="text-sm text-foreground font-medium transition-colors">Cursos</a>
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

      {/* Hero */}
      <section className="py-16 px-6 text-center">
        <h1 className="text-3xl md:text-5xl font-extrabold text-foreground leading-tight mb-4">
          Programas de formación en IA<br />y habilidades digitales
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-3">
          Diseñados para equipos reales, con metodología práctica y medición de impacto. Virtuales o presenciales, adaptados al nivel y rol de cada persona.
        </p>
        <p className="text-sm text-muted-foreground">
          Precios por grupo de hasta 30 personas · Sin IVA en modalidad virtual
        </p>
      </section>

      {/* Filters */}
      <section className="px-6 pb-8">
        <div className="max-w-6xl mx-auto space-y-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground mr-3">Línea</span>
            <div className="inline-flex flex-wrap gap-2 mt-1">
              <Pill label="Todas" active={lineaFilter === 'Todas'} onClick={() => setLineaFilter('Todas')} />
              {LINEAS.map(l => <Pill key={l} label={l} active={lineaFilter === l} onClick={() => setLineaFilter(l)} />)}
            </div>
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground mr-3">Duración</span>
            <div className="inline-flex flex-wrap gap-2 mt-1">
              {DURACION_LABELS.map((l, i) => (
                <Pill key={l} label={l} active={duracionFilter === DURACION_VALUES[i]} onClick={() => setDuracionFilter(DURACION_VALUES[i])} />
              ))}
            </div>
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground mr-3">Modalidad</span>
            <div className="inline-flex flex-wrap gap-2 mt-1">
              <Pill label="Virtual" active={modalidadFilter === 'Virtual'} onClick={() => setModalidadFilter('Virtual')} />
              <Pill label="Presencial" active={modalidadFilter === 'Presencial'} onClick={() => setModalidadFilter('Presencial')} />
            </div>
          </div>
        </div>
      </section>

      {/* Program Grid */}
      <section className="px-6 pb-16">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(p => (
            <div key={p.id} className="rounded-xl border border-border bg-card p-6 flex flex-col">
              <span
                className="self-start text-[11px] font-bold px-2.5 py-1 rounded-full mb-3"
                style={{ backgroundColor: `${p.lineaColor}20`, color: p.lineaColor }}
              >
                {p.linea}
              </span>
              <h3 className="text-lg font-bold text-foreground mb-2">{p.nombre}</h3>
              <p className="text-sm text-muted-foreground mb-4 flex-1">{p.descripcion}</p>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {p.dimLabels.map(d => (
                  <span key={d} className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{d}</span>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mb-1">Duración: {p.duraciones.map(d => `${d}h`).join(' / ')}</p>
              <p className="text-sm font-bold text-foreground mb-4">Desde {formatCOP(p.precioBase)} / grupo</p>
              <Button variant="outline" size="sm" onClick={() => openCotizador(p.id)}>
                Cotizar este programa ›
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* Floating cotizador button */}
      <button
        onClick={() => setCotizadorOpen(true)}
        className="fixed bottom-6 right-6 z-40 bg-primary text-primary-foreground rounded-full px-6 py-3 font-bold text-sm shadow-lg hover:bg-primary/90 transition-all"
      >
        🧮 Cotizador {selectedIds.length > 0 && `(${selectedIds.length})`}
      </button>

      {/* Cotizador Sheet */}
      <Sheet open={cotizadorOpen} onOpenChange={setCotizadorOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto bg-card border-border">
          <SheetHeader>
            <SheetTitle className="text-foreground">Cotizador BeTek</SheetTitle>
          </SheetHeader>

          <div className="mt-6 space-y-6">
            {/* Program selection */}
            <div>
              <label className="text-sm font-medium text-foreground mb-3 block">Programas seleccionados</label>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {PROGRAMAS.map(p => (
                  <label key={p.id} className="flex items-start gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(p.id)}
                      onChange={() => toggleProgram(p.id)}
                      className="mt-1 rounded border-border"
                    />
                    <span className={`text-sm transition-colors ${selectedIds.includes(p.id) ? 'text-foreground font-medium' : 'text-muted-foreground group-hover:text-foreground'}`}>
                      {p.nombre}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Personas */}
            <div>
              <div className="flex justify-between mb-2">
                <label className="text-sm text-muted-foreground">Número de personas</label>
                <span className="text-sm font-bold text-foreground">{personas}</span>
              </div>
              <Slider value={[personas]} onValueChange={v => setPersonas(v[0])} min={10} max={500} step={10} />
              <p className="text-xs text-muted-foreground mt-1">{Math.ceil(personas / 30)} grupo(s) de máx. 30</p>
            </div>

            {/* Duración */}
            <div>
              <label className="text-sm text-muted-foreground mb-2 block">Duración por programa</label>
              <div className="grid grid-cols-3 gap-2">
                {(['basico', 'estandar', 'profundo'] as const).map(d => (
                  <button
                    key={d}
                    onClick={() => setDuracion(d)}
                    className={`rounded-lg py-2 px-3 text-sm font-medium transition-all ${
                      duracion === d ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {d === 'basico' ? '4h Básico' : d === 'estandar' ? '6h Estándar' : '8h Profundo'}
                  </button>
                ))}
              </div>
            </div>

            {/* Modalidad */}
            <div>
              <label className="text-sm text-muted-foreground mb-2 block">Modalidad</label>
              <div className="grid grid-cols-2 gap-2">
                {(['virtual', 'presencial'] as const).map(m => (
                  <button
                    key={m}
                    onClick={() => setModalidad(m)}
                    className={`rounded-lg py-2 px-3 text-sm font-medium capitalize transition-all ${
                      modalidad === m ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* Desglose */}
            {cotizaciones.length > 0 && (
              <div className="rounded-lg bg-background p-5 border border-border space-y-2">
                <h4 className="text-sm font-bold text-foreground mb-3">Desglose</h4>
                {cotizaciones.map(c => (
                  <div key={c.programa.id} className="flex justify-between text-sm">
                    <span className="text-muted-foreground truncate mr-2">{c.programa.nombre} ({c.grupos} grupo{c.grupos > 1 ? 's' : ''})</span>
                    <span className="text-foreground font-medium whitespace-nowrap">{formatCOP(c.subtotal + c.descuento)}</span>
                  </div>
                ))}
                <div className="border-t border-border pt-2 mt-2 space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="text-foreground">{formatCOP(subtotalBruto)}</span>
                  </div>
                  {descuentoTotal > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Descuento volumen</span>
                      <span className="text-green-500">-{formatCOP(descuentoTotal)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-bold border-t border-border pt-2 mt-2">
                    <span className="text-foreground">Total estimado</span>
                    <span className="text-primary">{formatCOP(totalEstimado)}</span>
                  </div>
                </div>
                <p className="text-[10px] text-muted-foreground mt-2">(± 10% según alcance final)</p>
                {modalidad === 'virtual' && (
                  <p className="text-[10px] text-muted-foreground">Formación virtual excluida de IVA según normativa colombiana.</p>
                )}

                <Button asChild className="w-full mt-4" size="lg">
                  <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                    Solicitar propuesta formal ›
                  </a>
                </Button>
              </div>
            )}

            {cotizaciones.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">Selecciona al menos un programa para ver el estimado.</p>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
