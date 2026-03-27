import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { ScoreRing } from '@/components/ScoreRing';
import { Radar, RadarChart as RechartsRadar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts';

function RadarChartInd({ data }: { data: { dimension: string; label: string; value: number }[] }) {
  const chartData = data.map(d => ({ dimension: d.label, short: d.dimension, score: d.value, fullMark: 100 }));
  return (
    <ResponsiveContainer width="100%" height={300}>
      <RechartsRadar cx="50%" cy="50%" outerRadius="75%" data={chartData}>
        <PolarGrid stroke="hsl(217, 35%, 15%)" />
        <PolarAngleAxis dataKey="short" tick={{ fill: 'hsl(215, 30%, 54%)', fontSize: 12, fontFamily: 'DM Sans' }} />
        <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
        <Radar name="Score" dataKey="score" stroke="hsl(255, 82%, 60%)" fill="hsl(255, 82%, 60%)" fillOpacity={0.25} strokeWidth={2} />
        <Tooltip contentStyle={{ backgroundColor: 'hsl(216, 40%, 7%)', border: '1px solid hsl(255, 82%, 60%, 0.2)', borderRadius: '8px', color: '#fff', fontFamily: 'DM Sans' }} />
      </RechartsRadar>
    </ResponsiveContainer>
  );
}
import {
  TipoRol,
  ROLES_INFO,
  DIMENSIONES_IND,
  getPreguntasParaRol,
  calcularScoresInd,
  getNivelInd,
  detectarAlertas,
} from '@/data/diagnostico-individual';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

type Phase = 'intro' | 'rol' | 'preguntas' | 'resultado';

export default function DiagnosticoIndividualPage() {
  const [phase, setPhase] = useState<Phase>('intro');
  const [rol, setRol] = useState<TipoRol | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [respuestas, setRespuestas] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const preguntas = useMemo(() => (rol ? getPreguntasParaRol(rol) : []), [rol]);

  const resultados = useMemo(() => {
    if (!rol || Object.keys(respuestas).length < preguntas.length) return null;
    const scores = calcularScoresInd(respuestas, rol);
    const nivel = getNivelInd(scores.overall);
    const alertas = detectarAlertas(respuestas, rol);
    return { scores, nivel, alertas };
  }, [respuestas, rol, preguntas.length]);

  const handleSelectRol = (r: TipoRol) => {
    setRol(r);
    setRespuestas({});
    setCurrentQ(0);
    setPhase('preguntas');
  };

  const handleAnswer = (value: number) => {
    const pregunta = preguntas[currentQ];
    const newResp = { ...respuestas, [pregunta.id]: value };
    setRespuestas(newResp);

    if (currentQ < preguntas.length - 1) {
      setTimeout(() => setCurrentQ(c => c + 1), 300);
    } else {
      handleFinish(newResp);
    }
  };

  const handleFinish = async (finalResp: Record<string, number>) => {
    if (!rol) return;
    setSaving(true);
    const scores = calcularScoresInd(finalResp, rol);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data: perfil } = await supabase
          .from('perfiles')
          .select('empresa_id')
          .eq('id', session.user.id)
          .single();

        await supabase.from('diagnosticos_ind').insert([{
          perfil_id: session.user.id,
          empresa_id: perfil?.empresa_id ?? null,
          respuestas: JSON.parse(JSON.stringify(finalResp)),
          scores: JSON.parse(JSON.stringify({ ...scores.dimensiones, overall: scores.overall, tipo_rol: rol })),
          area: ROLES_INFO[rol].titulo,
        }]);
      }
    } catch {
      // Silent — results still show
    }

    setSaving(false);
    setPhase('resultado');
  };

  // ═══════════════ PHASE: INTRO ═══════════════
  if (phase === 'intro') {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="border-b border-border px-6 py-4">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors text-sm">← Inicio</Link>
            <Logo size="sm" linkTo="/" />
            <span className="text-sm text-muted-foreground">Diagnóstico personal</span>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="max-w-lg text-center">
            <span className="text-4xl mb-4 block">👤</span>
            <h1 className="font-heading text-3xl font-extrabold text-foreground mb-4">
              Diagnóstico individual
            </h1>
            <p className="text-muted-foreground mb-6 leading-relaxed">
              Este diagnóstico mide tus habilidades digitales reales según tu rol.
              Es diferente al diagnóstico organizacional — respóndelo pensando
              en tu trabajo del día a día, no en cómo funciona la empresa en general.
            </p>
            <p className="text-sm text-muted-foreground mb-8">
              Si eres líder y quieres diagnosticar tu organización,{' '}
              <Link to="/diagnostico" className="text-primary hover:underline">
                haz clic aquí para el diagnóstico organizacional →
              </Link>
            </p>
            <Button size="lg" onClick={() => setPhase('rol')} className="px-8">
              Comenzar_
            </Button>
            <p className="text-xs text-muted-foreground mt-4">9–12 preguntas · ~5 minutos</p>
          </div>
        </main>
      </div>
    );
  }

  // ═══════════════ PHASE: ROL SELECTION ═══════════════
  if (phase === 'rol') {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="border-b border-border px-6 py-4">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <button onClick={() => setPhase('intro')} className="text-muted-foreground hover:text-foreground transition-colors text-sm">← Atrás</button>
            <Logo size="sm" linkTo="/" />
            <span className="text-sm text-muted-foreground">Diagnóstico personal</span>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="max-w-2xl w-full">
            <div className="text-center mb-10">
              <h1 className="font-heading text-3xl font-extrabold text-foreground mb-3">
                ¿Cuál es tu tipo de rol?
              </h1>
              <p className="text-muted-foreground">
                Esto determina qué dimensiones evaluaremos. No es una pregunta evaluativa.
              </p>
            </div>

            <div className="grid gap-4">
              {(Object.entries(ROLES_INFO) as [TipoRol, typeof ROLES_INFO[TipoRol]][]).map(([key, info]) => {
                const totalPreguntas = getPreguntasParaRol(key).length;
                return (
                  <button
                    key={key}
                    onClick={() => handleSelectRol(key)}
                    className="flex items-start gap-4 p-5 rounded-lg bg-card border border-border hover:border-primary/40 transition-all text-left group"
                  >
                    <span className="text-3xl mt-0.5">{info.emoji}</span>
                    <div className="flex-1">
                      <h3 className="font-heading font-bold text-foreground group-hover:text-primary transition-colors">
                        {info.titulo}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-1">{info.descripcion}</p>
                      <span className="text-xs text-muted-foreground mt-2 inline-block">
                        {totalPreguntas} preguntas • ~{Math.ceil(totalPreguntas * 0.7)} minutos
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ═══════════════ PHASE: PREGUNTAS ═══════════════
  if (phase === 'preguntas') {
    const pregunta = preguntas[currentQ];
    const dimInfo = DIMENSIONES_IND.find(d => d.id === pregunta.dimension);
    const progress = ((currentQ) / preguntas.length) * 100;

    return (
      <div className="min-h-screen bg-background flex flex-col">
        {/* Progress bar */}
        <div className="h-1 bg-card">
          <div
            className="h-full bg-primary transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        <header className="border-b border-border px-6 py-4">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              {currentQ > 0 ? (
                <button
                  onClick={() => setCurrentQ(c => c - 1)}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  ← Anterior
                </button>
              ) : (
                <button
                  onClick={() => setPhase('rol')}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  ← Cambiar rol
                </button>
              )}
            </div>
            <Logo size="sm" linkTo="/" />
            <span className="text-sm text-muted-foreground">
              {currentQ + 1} / {preguntas.length}
            </span>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-8">
          <div className="max-w-2xl w-full">
            {/* Dimension badge */}
            <div className="flex items-center gap-2 mb-6">
              <span className="text-lg">{dimInfo?.icono}</span>
              <span className="text-xs font-medium text-primary uppercase tracking-wider">
                {dimInfo?.nombre}
              </span>
            </div>

            {/* Context (italic for situational) */}
            {pregunta.contexto && (
              <p className="text-muted-foreground italic mb-4 text-sm leading-relaxed">
                {pregunta.contexto}
              </p>
            )}

            {/* Question */}
            <h2 className="font-heading text-xl md:text-2xl font-bold text-foreground mb-2">
              {pregunta.pregunta}
            </h2>

            {/* Instruction hint */}
            {pregunta.instruccion && (
              <p className="text-xs text-muted-foreground mb-6">{pregunta.instruccion}</p>
            )}

            {/* Temporal anchor for A questions */}
            {pregunta.tipo === 'A' && pregunta.pregunta.includes('últimos 3 meses') && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/10 text-accent text-xs font-medium mb-6">
                📅 Últimos 3 meses
              </div>
            )}

            {!pregunta.instruccion && !pregunta.contexto && <div className="mb-6" />}

            {/* Options */}
            <div className="grid gap-3 mt-4">
              {pregunta.opciones.map((opcion, idx) => {
                const isSelected = respuestas[pregunta.id] === idx;
                return (
                  <button
                    key={idx}
                    onClick={() => handleAnswer(idx)}
                    className={`text-left p-4 rounded-lg border transition-all duration-200 ${
                      isSelected
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-border bg-card hover:border-primary/30 text-foreground/90 hover:text-foreground'
                    }`}
                  >
                    <span className="text-sm leading-relaxed">{opcion}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ═══════════════ PHASE: RESULTADO ═══════════════
  if (!resultados || !rol) return null;

  const { scores, nivel, alertas } = resultados;
  const activeDims = DIMENSIONES_IND.filter(d => d.roles.includes(rol));
  const radarData = activeDims.map(d => ({
    dimension: d.id,
    label: d.nombre,
    value: scores.dimensiones[d.id] ?? 0,
  }));

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Logo size="md" linkTo="/" />
          <span className="text-sm text-muted-foreground">
            {ROLES_INFO[rol].emoji} {ROLES_INFO[rol].titulo}
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10 space-y-10">
        {/* Score hero */}
        <div className="text-center">
          <ScoreRing score={scores.overall} size={160} />
          <div className="mt-4">
            <span className="text-3xl mr-2">{nivel.emoji}</span>
            <h2 className={`font-heading text-2xl font-extrabold inline ${nivel.color}`}>
              {nivel.nivel}
            </h2>
          </div>
          <p className="text-muted-foreground mt-2 max-w-lg mx-auto">{nivel.mensaje}</p>
        </div>

        {/* Radar */}
        <div className="bg-card rounded-lg border border-border p-6">
          <h3 className="font-heading font-bold text-foreground mb-4">Tu radar de competencias</h3>
          <RadarChartInd data={radarData} />
        </div>

        {/* Alertas */}
        {alertas.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-heading font-bold text-foreground">Insights de tu perfil</h3>
            {alertas.map((alerta, i) => (
              <div
                key={i}
                className={`flex gap-3 p-4 rounded-lg border ${
                  alerta.tipo === 'equilibrado'
                    ? 'border-success/30 bg-success/5'
                    : alerta.tipo === 'brecha-ka'
                    ? 'border-warning/30 bg-warning/5'
                    : 'border-primary/30 bg-primary/5'
                }`}
              >
                <span className="text-lg shrink-0">{alerta.icono}</span>
                <p className="text-sm text-foreground/90">{alerta.mensaje}</p>
              </div>
            ))}
          </div>
        )}

        {/* Dimensions */}
        <div>
          <h3 className="font-heading font-bold text-foreground mb-4">Detalle por dimensión</h3>
          <div className="grid md:grid-cols-2 gap-4">
            {activeDims.map(dim => {
              const dimScore = scores.dimensiones[dim.id] ?? 0;
              const dimNivel = getNivelInd(dimScore);
              return (
                <div key={dim.id} className="bg-card rounded-lg border border-border p-4 card-accent-top">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-heading font-bold text-sm text-foreground">{dim.icono} {dim.nombre}</h4>
                    <span className={`text-sm font-bold ${dimNivel.color}`}>{dimScore}%</span>
                  </div>
                  <div className="h-2 bg-card-secondary rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${dimScore}%` }} />
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">{dimNivel.emoji} {dimNivel.nivel}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* KSA breakdown per dimension */}
        <div>
          <h3 className="font-heading font-bold text-foreground mb-4">Desglose K·S·A por dimensión</h3>
          <div className="grid md:grid-cols-2 gap-4">
            {activeDims.map(dim => {
              const K = respuestas[`${dim.id}-K`] ?? 0;
              const S = respuestas[`${dim.id}-S`] ?? 0;
              const A = respuestas[`${dim.id}-A`] ?? 0;
              return (
                <div key={dim.id} className="bg-card rounded-lg border border-border p-4">
                  <h4 className="font-heading font-bold text-sm text-foreground mb-3">
                    {dim.icono} {dim.nombre}
                  </h4>
                  <div className="space-y-2">
                    {[
                      { label: 'Conocimiento', value: K, weight: '25%' },
                      { label: 'Habilidad', value: S, weight: '50%' },
                      { label: 'Actitud', value: A, weight: '25%' },
                    ].map(item => (
                      <div key={item.label} className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground w-24">{item.label} <span className="opacity-50">({item.weight})</span></span>
                        <div className="flex-1 h-2 bg-card-secondary rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full transition-all"
                            style={{ width: `${(item.value / 3) * 100}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-foreground w-6 text-right">{item.value}/3</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CTA */}
        <div className="text-center pb-8">
          <p className="text-muted-foreground mb-4">
            {saving ? 'Guardando resultados...' : '¿Quieres guardar tu historial y comparar con tu equipo?'}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button onClick={() => { setPhase('intro'); setRespuestas({}); setCurrentQ(0); setRol(null); }}>
              Repetir diagnóstico
            </Button>
            <Link to="/registro">
              <Button variant="outline">Crear cuenta</Button>
            </Link>
          </div>
        </div>
      </main>

      <footer className="border-t border-border px-6 py-4 text-center">
        <p className="text-xs text-muted-foreground">
          BeTek Radar — Un producto de <a href="https://betek.la" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">BeTek</a> • Grupo Makaia
        </p>
      </footer>
    </div>
  );
}
