import { useState, useCallback, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { PREGUNTAS, DIMENSIONES, calcularScores, getNivelColor, getNivelOrg } from '@/data/diagnostico-preguntas';
import { getProgramasRecomendados } from '@/data/programas';
import { ScoreRing } from '@/components/ScoreRing';
import { RadarChart } from '@/components/RadarChart';
import { DimensionCard } from '@/components/DimensionCard';
import { InsightItem } from '@/components/InsightItem';
import { Cotizador } from '@/components/Cotizador';
import { ProgramCard } from '@/components/ProgramCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

type Phase = 'intro' | 'diagnostico' | 'contacto' | 'resultado';

const SECTORES = [
  'Financiero/Banca/Seguros', 'Salud/Farmacéutico', 'Manufactura/Industria',
  'Retail/Consumo masivo', 'Sector público/Gobierno', 'Energía/Utilities/Telecomunicaciones',
  'Servicios profesionales/Consultoría', 'Tecnología', 'Educación', 'Otro',
];
const TAMANOS = ['50–200 personas', '200–1.000 personas', '1.000–5.000 personas', 'Más de 5.000 personas'];
const PREFERENCIAS = ['Correo electrónico', 'WhatsApp', 'Llamada telefónica', 'Videollamada'];

const DIMS_ORDER = ['I', 'L', 'C', 'D', 'T', 'F'];
const TOTAL_STEPS = PREGUNTAS.length + 1; // 24 questions + 1 form

function renderContexto(ctx: string) {
  // Bold text wrapped in ** **
  const parts = ctx.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="text-foreground font-bold">{part.slice(2, -2)}</strong>;
    }
    return <span key={i}>{part}</span>;
  });
}

export default function DiagnosticoPage() {
  const [phase, setPhase] = useState<Phase>('intro');
  const [currentQ, setCurrentQ] = useState(0);
  const [respuestas, setRespuestas] = useState<Record<string, number>>({});
  const [contacto, setContacto] = useState({
    nombre: '', correo: '', empresa: '',
  });
  const [scores, setScores] = useState<ReturnType<typeof calcularScores> | null>(null);
  const [saving, setSaving] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authUserData, setAuthUserData] = useState<{ nombre: string; correo: string; empresa: string; empresaId: string | null } | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const autoAdvanceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Check auth state and load profile data
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setIsAuthenticated(true);
        const { data: perfil } = await supabase.from('perfiles').select('nombre, empresa_id').eq('id', session.user.id).single();
        let empresaNombre = '';
        let empresaId: string | null = null;
        if (perfil?.empresa_id) {
          empresaId = perfil.empresa_id;
          const { data: empresa } = await supabase.from('empresas').select('nombre').eq('id', perfil.empresa_id).single();
          empresaNombre = empresa?.nombre || '';
        }
        setAuthUserData({
          nombre: perfil?.nombre || session.user.email || '',
          correo: session.user.email || '',
          empresa: empresaNombre,
          empresaId,
        });
      }
    };
    checkAuth();
  }, []);

  const pregunta = PREGUNTAS[currentQ];
  const dimActual = pregunta ? DIMENSIONES[pregunta.dimension] : null;
  const progress = ((currentQ + 1) / TOTAL_STEPS) * 100;

  // Which dimensions are completed
  const completedDims = new Set<string>();
  const currentDim = pregunta?.dimension;
  for (const q of PREGUNTAS) {
    if (q.dimension === currentDim) break;
    completedDims.add(q.dimension);
  }

  useEffect(() => {
    return () => {
      if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
    };
  }, []);

  const goToQuestion = useCallback((idx: number) => {
    setAnimating(true);
    setTimeout(() => {
      setCurrentQ(idx);
      setAnimating(false);
    }, 150);
  }, []);

  const finishDiagnostico = useCallback(async (newRespuestas: Record<string, number>) => {
    const result = calcularScores(newRespuestas);
    setScores(result);

    if (isAuthenticated && authUserData) {
      // Authenticated: skip form, save directly
      setSaving(true);
      try {
        const diagInsert: Record<string, unknown> = {
          empresa_id: authUserData.empresaId,
          creado_por: (await supabase.auth.getUser()).data.user?.id,
          respuestas: newRespuestas,
          scores: { ...result.dimensiones, overall: result.overall },
          nivel: result.nivel,
        };
        await supabase.from('diagnosticos_org').insert(diagInsert as never);
        toast({ title: '¡Diagnóstico guardado!', description: 'Resultados almacenados en tu cuenta.' });
      } catch (err) {
        console.error(err);
      } finally {
        setSaving(false);
      }
      setPhase('resultado');
    } else {
      setPhase('contacto');
    }
  }, [isAuthenticated, authUserData, toast]);

  const handleAnswer = useCallback((value: number) => {
    if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
    const newRespuestas = { ...respuestas, [pregunta.id]: value };
    setRespuestas(newRespuestas);

    autoAdvanceRef.current = setTimeout(() => {
      if (currentQ < PREGUNTAS.length - 1) {
        goToQuestion(currentQ + 1);
      } else {
        finishDiagnostico(newRespuestas);
      }
    }, 380);
  }, [respuestas, pregunta, currentQ, goToQuestion, finishDiagnostico]);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scores) return;
    setSaving(true);

    try {
      const { data: empresa, error: empError } = await supabase
        .from('empresas')
        .insert({ nombre: contacto.empresa })
        .select('id')
        .single();
      if (empError) throw empError;

      const diagInsert: Record<string, unknown> = {
        empresa_id: empresa.id,
        respuestas: respuestas,
        scores: { ...scores.dimensiones, overall: scores.overall },
        nivel: scores.nivel,
      };
      const { error: diagError } = await supabase
        .from('diagnosticos_org')
        .insert(diagInsert as never);
      if (diagError) throw diagError;

      toast({ title: '¡Diagnóstico guardado!', description: 'Tus resultados han sido almacenados.' });
      setPhase('resultado');
    } catch (err) {
      console.error(err);
      toast({ title: 'Error', description: 'No se pudo guardar. Puedes ver tus resultados de todas formas.', variant: 'destructive' });
      setPhase('resultado');
    } finally {
      setSaving(false);
    }
  };

  const generateInsights = () => {
    if (!scores) return [];
    const dims = Object.entries(scores.dimensiones).sort((a, b) => a[1] - b[1]);
    const insights: { type: 'brecha' | 'fortaleza' | 'oportunidad'; text: string }[] = [];
    dims.filter(([, s]) => s < 33).forEach(([d]) => {
      const dim = DIMENSIONES[d];
      insights.push({ type: 'brecha', text: `${dim.nombre} es una brecha crítica con score ${scores.dimensiones[d]}/100. Requiere atención inmediata.` });
    });
    dims.filter(([, s]) => s >= 66).forEach(([d]) => {
      const dim = DIMENSIONES[d];
      insights.push({ type: 'fortaleza', text: `${dim.nombre} es una fortaleza con score ${scores.dimensiones[d]}/100. Mantener y potenciar.` });
    });
    dims.filter(([, s]) => s >= 33 && s < 66).forEach(([d]) => {
      const dim = DIMENSIONES[d];
      insights.push({ type: 'oportunidad', text: `${dim.nombre} tiene oportunidad de mejora (${scores.dimensiones[d]}/100). Un plan de formación puede acelerar el progreso.` });
    });
    return insights;
  };

  // ─── INTRO ───
  if (phase === 'intro') {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="border-b border-border px-6 py-4">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors text-sm">← Inicio</Link>
            <Logo size="sm" linkTo="/" />
            <span className="text-sm text-muted-foreground">Diagnóstico empresa</span>
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="max-w-lg text-center">
            <span className="text-4xl mb-4 block">🏢</span>
            <h1 className="font-heading text-3xl font-extrabold text-foreground mb-4">Diagnóstico de Preparación para la IA</h1>
            <p className="text-muted-foreground mb-6 leading-relaxed">
              Este diagnóstico está diseñado para ser respondido por un líder (CEO, gerente, director de RRHH o CTO) con visión global de la organización.
            </p>
            <p className="text-sm text-muted-foreground mb-8">
              Si eres colaborador y quieres diagnosticar tu preparación personal para la IA,{' '}
              <Link to="/diagnostico-individual" className="text-primary hover:underline">haz clic aquí para el diagnóstico individual →</Link>
            </p>
            <Button size="lg" onClick={() => setPhase('diagnostico')} className="px-8">Comenzar diagnóstico_</Button>
            <p className="text-xs text-muted-foreground mt-4">24 preguntas · ~10 minutos</p>
          </div>
        </main>
      </div>
    );
  }

  // ─── DIAGNOSTICO ───
  if (phase === 'diagnostico' && pregunta) {
    const isSelected = respuestas[pregunta.id] !== undefined;

    return (
      <div className="min-h-screen bg-background flex flex-col">
        {/* Header */}
        <header className="border-b border-border px-6 py-3">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <button
              onClick={() => currentQ > 0 ? goToQuestion(currentQ - 1) : setPhase('intro')}
              className="text-muted-foreground hover:text-foreground transition-colors text-sm"
            >← Atrás</button>
            <Logo size="sm" linkTo="/" />
            <span className="text-sm text-muted-foreground">Pregunta {currentQ + 1}/{PREGUNTAS.length}</span>
          </div>
        </header>

        {/* Progress bar */}
        <div className="h-1 bg-muted">
          <div
            className="h-full transition-all duration-500"
            style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #6C46EB, #280384)' }}
          />
        </div>

        {/* Dimension pills */}
        <div className="px-6 py-3 border-b border-border/50">
          <div className="max-w-3xl mx-auto flex gap-2 overflow-x-auto scrollbar-none">
            {DIMS_ORDER.map(d => {
              const dim = DIMENSIONES[d];
              const isActive = d === currentDim;
              const isDone = completedDims.has(d);
              return (
                <span
                  key={d}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                    isActive
                      ? 'text-primary-foreground'
                      : isDone
                        ? 'bg-muted/50 text-muted-foreground'
                        : 'bg-transparent text-muted-foreground/50'
                  }`}
                  style={isActive ? { backgroundColor: dim.color } : undefined}
                >
                  {isDone && <span className="text-success">✓</span>}
                  <span>{dim.icon}</span>
                  <span className="hidden sm:inline">{dim.nombre}</span>
                </span>
              );
            })}
          </div>
        </div>

        {/* Question area */}
        <main className="flex-1 flex items-start justify-center p-6 pt-8 overflow-y-auto">
          <div
            className={`max-w-2xl w-full transition-all duration-300 ${
              animating ? 'opacity-0 translate-y-3' : 'opacity-100 translate-y-0'
            }`}
          >
            {/* Dimension chip + subdimension */}
            <div className="flex items-center gap-2 mb-4 flex-wrap">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium text-white"
                style={{ backgroundColor: dimActual?.color }}
              >
                {dimActual?.icon} {dimActual?.nombre}
              </span>
              <span className="text-xs text-muted-foreground">· {pregunta.subdimension}</span>
            </div>

            {/* Question text */}
            <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-foreground mb-5 leading-tight">
              {pregunta.texto}
            </h2>

            {/* Context block */}
            <div className="mb-6 rounded-lg p-4" style={{ backgroundColor: 'rgba(108,70,235,0.07)', borderLeft: '2px solid #6C46EB' }}>
              <div className="flex items-start gap-2">
                <span className="text-sm flex-shrink-0">💡</span>
                <p className="text-[13px] text-muted-foreground leading-relaxed">
                  {renderContexto(pregunta.contexto)}
                </p>
              </div>
            </div>

            {/* Options */}
            {pregunta.tipo === 'scale' ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {pregunta.opciones.map((op, i) => {
                  const selected = respuestas[pregunta.id] === i;
                  return (
                    <button
                      key={i}
                      onClick={() => handleAnswer(i)}
                      className={`relative flex flex-col items-center text-center p-4 rounded-xl border-2 transition-all ${
                        selected
                          ? 'border-primary bg-primary/10'
                          : 'border-border bg-card hover:border-primary/30'
                      }`}
                    >
                      {selected && (
                        <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary flex items-center justify-center text-white text-xs">✓</span>
                      )}
                      <span className="text-[28px] mb-2">{op.emoji}</span>
                      <span className="text-sm font-bold text-foreground mb-1">{op.label}</span>
                      <span className="text-xs text-muted-foreground leading-tight">{op.subtexto}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2">
                {pregunta.opciones.map((op, i) => {
                  const selected = respuestas[pregunta.id] === i;
                  return (
                    <button
                      key={i}
                      onClick={() => handleAnswer(i)}
                      className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-xl border-2 transition-all text-left group ${
                        selected
                          ? 'border-primary bg-primary/10'
                          : 'border-border bg-card hover:border-primary/30 hover:translate-x-[3px]'
                      }`}
                    >
                      <span className="w-9 h-9 rounded-full bg-muted/50 flex items-center justify-center text-lg flex-shrink-0">
                        {op.emoji}
                      </span>
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-bold text-foreground">{op.label}</span>
                        <span className="text-xs text-muted-foreground ml-2">{op.subtexto}</span>
                      </div>
                      {selected && (
                        <span className="w-5 h-5 rounded-full bg-primary flex items-center justify-center text-white text-xs flex-shrink-0">✓</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between mt-8">
              <button
                onClick={() => currentQ > 0 ? goToQuestion(currentQ - 1) : setPhase('intro')}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >← Atrás</button>
              <Button
                disabled={!isSelected}
                onClick={() => {
                  if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
                  if (currentQ < PREGUNTAS.length - 1) {
                    goToQuestion(currentQ + 1);
                  } else {
                    const result = calcularScores(respuestas);
                    setScores(result);
                    setPhase('contacto');
                  }
                }}
                className={`transition-opacity ${isSelected ? 'opacity-100' : 'opacity-35'}`}
              >
                Siguiente ›
              </Button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ─── CONTACTO (FORM — Step 25) ───
  if (phase === 'contacto') {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="border-b border-border px-6 py-3">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <button onClick={() => { setPhase('diagnostico'); setCurrentQ(PREGUNTAS.length - 1); }} className="text-muted-foreground hover:text-foreground transition-colors text-sm">← Atrás</button>
            <Logo size="sm" linkTo="/" />
            <span className="text-sm text-muted-foreground">Paso {TOTAL_STEPS}/{TOTAL_STEPS}</span>
          </div>
        </header>
        <div className="h-1 bg-muted"><div className="h-full w-full" style={{ background: 'linear-gradient(90deg, #6C46EB, #280384)' }} /></div>

        <main className="flex-1 flex items-start justify-center p-6 pt-10 overflow-y-auto">
          <div className="max-w-lg w-full">
            <h2 className="font-heading text-2xl font-extrabold text-foreground mb-2 text-center">
              Último paso — ¿a quién enviamos el diagnóstico?
            </h2>
            <div className="mb-6 rounded-lg p-4 text-center" style={{ backgroundColor: 'rgba(108,70,235,0.07)', borderLeft: '2px solid #6C46EB' }}>
              <p className="text-[13px] text-muted-foreground">
                💡 Su informe incluye puntaje por dimensión, gráfica de madurez, programas BeTek recomendados y cotizador de inversión orientativo.
              </p>
            </div>

            <form onSubmit={handleContactSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">Nombre *</label>
                  <Input required value={contacto.nombre} onChange={e => setContacto(p => ({ ...p, nombre: e.target.value }))} placeholder="Tu nombre" />
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">Cargo *</label>
                  <Input required value={contacto.cargo} onChange={e => setContacto(p => ({ ...p, cargo: e.target.value }))} placeholder="Gerente de RRHH / CEO / CTO" />
                </div>
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Correo corporativo *</label>
                <Input required type="email" value={contacto.correo} onChange={e => setContacto(p => ({ ...p, correo: e.target.value }))} placeholder="tu@empresa.com" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">Empresa *</label>
                  <Input required value={contacto.empresa} onChange={e => setContacto(p => ({ ...p, empresa: e.target.value }))} placeholder="Nombre empresa" />
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">Sector</label>
                  <select
                    value={contacto.sector}
                    onChange={e => setContacto(p => ({ ...p, sector: e.target.value }))}
                    className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground"
                  >
                    <option value="">Seleccionar</option>
                    {SECTORES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">Tamaño empresa</label>
                  <select
                    value={contacto.tamano}
                    onChange={e => setContacto(p => ({ ...p, tamano: e.target.value }))}
                    className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground"
                  >
                    <option value="">Seleccionar</option>
                    {TAMANOS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">WhatsApp / Teléfono</label>
                  <Input value={contacto.telefono} onChange={e => setContacto(p => ({ ...p, telefono: e.target.value }))} placeholder="+57 300 000 0000" />
                </div>
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">¿Cómo prefiere que lo contactemos?</label>
                <select
                  value={contacto.preferencia}
                  onChange={e => setContacto(p => ({ ...p, preferencia: e.target.value }))}
                  className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground"
                >
                  {PREFERENCIAS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>

              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                🔒 Información confidencial — no hacemos spam ni compartimos sus datos con terceros.
              </p>

              <Button type="submit" className="w-full" size="lg" disabled={saving}>
                {saving ? 'Guardando...' : 'Revelar mi radar ›'}
              </Button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  // ─── RESULTADO ───
  if (phase === 'resultado' && scores) {
    const insights = generateInsights();
    const recomendados = getProgramasRecomendados(scores.dimensiones);

    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-border px-6 py-4">
          <div className="max-w-5xl mx-auto flex items-center justify-between">
            <Logo size="md" linkTo="/" />
            <Button variant="outline" size="sm" onClick={() => navigate('/registro')}>Registrarme para guardar historial</Button>
          </div>
        </header>
        <main className="max-w-5xl mx-auto p-6 space-y-8">
          <div className="text-center">
            <h2 className="font-heading text-3xl font-extrabold text-foreground mb-2">Índice de Preparación para la IA</h2>
            <p className="text-muted-foreground mb-8">{contacto.empresa} • {contacto.sector}</p>
            <div className="relative inline-flex"><ScoreRing score={scores.overall} size={200} strokeWidth={12} /></div>
            {(() => {
              const nivelInfo = getNivelOrg(scores.overall);
              return (
                <div className="mt-4">
                  <span className="text-2xl mr-2">{nivelInfo.emoji}</span>
                  <span className={`inline-block px-4 py-1.5 rounded-full text-sm font-bold bg-${getNivelColor(scores.nivel)}/20 ${nivelInfo.color}`}>
                    {nivelInfo.nivel}
                  </span>
                  <p className="text-muted-foreground mt-2 max-w-lg mx-auto text-sm">{nivelInfo.mensaje}</p>
                </div>
              );
            })()}
          </div>
          <div className="rounded-lg bg-card p-6 border border-border">
            <h3 className="font-heading text-lg font-bold text-foreground mb-4">Radar de Preparación para la IA</h3>
            <RadarChart scores={scores.dimensiones} />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {Object.entries(DIMENSIONES).map(([key, dim]) => (
              <DimensionCard key={key} icon={dim.icon} nombre={dim.nombre} score={scores.dimensiones[key]} accentColor={dim.color} />
            ))}
          </div>
          <div className="rounded-lg bg-card p-6 border border-border">
            <h3 className="font-heading text-lg font-bold text-foreground mb-4">Insights clave</h3>
            <div className="space-y-4">{insights.map((ins, i) => <InsightItem key={i} type={ins.type} text={ins.text} />)}</div>
          </div>
          <div>
            <h3 className="font-heading text-lg font-bold text-foreground mb-4">Programas BeTek recomendados</h3>
            <div className="grid gap-3 sm:grid-cols-2">{recomendados.map(p => <ProgramCard key={p.id} programa={p} />)}</div>
          </div>
          <div className="rounded-lg bg-card p-6 border border-border"><Cotizador programasRecomendados={recomendados} /></div>
          <div className="text-center py-8">
            <h3 className="font-heading text-xl font-bold text-foreground mb-2">¿Listo para cerrar las brechas?</h3>
            <p className="text-muted-foreground mb-4">Regístrate para guardar tu historial y hacer seguimiento de tu evolución.</p>
            <Button size="lg" onClick={() => navigate('/registro')}>Crear cuenta gratuita</Button>
          </div>
        </main>
      </div>
    );
  }

  return null;
}
