import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { PREGUNTAS, DIMENSIONES, calcularScores, getNivelColor } from '@/data/diagnostico-preguntas';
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
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';

type Phase = 'intro' | 'diagnostico' | 'contacto' | 'resultado';

const SECTORES = ['Tecnología', 'Financiero', 'Gobierno', 'Manufactura', 'Retail', 'Salud', 'Educación', 'Servicios', 'Otro'];
const TAMANOS = ['50-200', '200-1000', '1000-5000', '5000+'];

export default function DiagnosticoPage() {
  const [phase, setPhase] = useState<Phase>('intro');
  const [currentQ, setCurrentQ] = useState(0);
  const [respuestas, setRespuestas] = useState<Record<string, number>>({});
  const [contacto, setContacto] = useState({ nombre: '', cargo: '', correo: '', empresa: '', sector: '', tamano: '', telefono: '', preferencia: 'email' });
  const [scores, setScores] = useState<ReturnType<typeof calcularScores> | null>(null);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const pregunta = PREGUNTAS[currentQ];
  const dimActual = pregunta ? DIMENSIONES[pregunta.dimension] : null;
  const progress = ((currentQ) / PREGUNTAS.length) * 100;

  const handleAnswer = useCallback((value: number) => {
    const newRespuestas = { ...respuestas, [pregunta.id]: value };
    setRespuestas(newRespuestas);

    if (currentQ < PREGUNTAS.length - 1) {
      setTimeout(() => setCurrentQ(c => c + 1), 300);
    } else {
      const result = calcularScores(newRespuestas);
      setScores(result);
      setPhase('contacto');
    }
  }, [respuestas, pregunta, currentQ]);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scores) return;
    setSaving(true);

    try {
      const { data: empresa, error: empError } = await supabase
        .from('empresas')
        .insert({ nombre: contacto.empresa, sector: contacto.sector, tamano: contacto.tamano })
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

  // INTRO PHASE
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
            <h1 className="font-heading text-3xl font-extrabold text-foreground mb-4">
              Diagnóstico organizacional
            </h1>
            <p className="text-muted-foreground mb-6 leading-relaxed">
              Este diagnóstico está diseñado para ser respondido por un líder
              (CEO, gerente, director de RRHH o CTO) con visión global de la organización.
            </p>
            <p className="text-sm text-muted-foreground mb-8">
              Si eres colaborador y quieres diagnosticar tus habilidades personales,{' '}
              <Link to="/diagnostico-individual" className="text-primary hover:underline">
                haz clic aquí para el diagnóstico individual →
              </Link>
            </p>
            <Button size="lg" onClick={() => setPhase('diagnostico')} className="px-8">
              Comenzar diagnóstico_
            </Button>
            <p className="text-xs text-muted-foreground mt-4">24 preguntas · ~10 minutos</p>
          </div>
        </main>
      </div>
    );
  }

  // DIAGNOSTICO PHASE
  if (phase === 'diagnostico' && pregunta) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="border-b border-border px-6 py-4">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              {currentQ > 0 && (
                <button onClick={() => setCurrentQ(c => c - 1)} className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                  ← Anterior
                </button>
              )}
              {currentQ === 0 && (
                <button onClick={() => setPhase('intro')} className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                  ← Atrás
                </button>
              )}
            </div>
            <Logo size="sm" linkTo="/" />
            <span className="text-sm text-muted-foreground">{currentQ + 1} / {PREGUNTAS.length}</span>
          </div>
        </header>

        {/* Progress */}
        <div className="h-1 bg-muted">
          <div className="h-full bg-primary transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>

        {/* Question */}
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-2xl w-full">
            <div className="flex items-center gap-2 mb-6">
              <span className="text-xl">{dimActual?.icon}</span>
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{dimActual?.nombre}</span>
            </div>

            <h2 className="font-heading text-2xl font-bold text-foreground mb-8 leading-tight">
              {pregunta.texto}
            </h2>

            <div className="grid gap-3">
              {pregunta.opciones.map((opcion, i) => (
                <button
                  key={i}
                  onClick={() => handleAnswer(i)}
                  className={`w-full text-left px-5 py-4 rounded-lg border transition-all ${
                    respuestas[pregunta.id] === i
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border bg-card text-foreground hover:border-primary/30 hover:bg-card/80'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full border border-border flex items-center justify-center text-xs font-medium text-muted-foreground flex-shrink-0">
                      {i}
                    </span>
                    <span className="text-sm">{opcion}</span>
                  </div>
                </button>
              ))}
            </div>

            {currentQ > 0 && (
              <button
                onClick={() => setCurrentQ(c => c - 1)}
                className="mt-6 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                ← Pregunta anterior
              </button>
            )}
          </div>
        </main>
      </div>
    );
  }

  // CONTACTO PHASE
  if (phase === 'contacto') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="max-w-lg w-full">
          <div className="text-center mb-8">
            <h1 className="font-heading text-3xl font-extrabold text-foreground mb-2">¡Diagnóstico completado!</h1>
            <p className="text-muted-foreground">Completa tus datos para ver tus resultados y guardar tu historial.</p>
          </div>

          <form onSubmit={handleContactSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Nombre completo*</label>
                <Input required value={contacto.nombre} onChange={e => setContacto(p => ({ ...p, nombre: e.target.value }))} placeholder="Tu nombre" />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Cargo*</label>
                <Input required value={contacto.cargo} onChange={e => setContacto(p => ({ ...p, cargo: e.target.value }))} placeholder="Tu cargo" />
              </div>
            </div>
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">Correo corporativo*</label>
              <Input required type="email" value={contacto.correo} onChange={e => setContacto(p => ({ ...p, correo: e.target.value }))} placeholder="tu@empresa.com" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Empresa*</label>
                <Input required value={contacto.empresa} onChange={e => setContacto(p => ({ ...p, empresa: e.target.value }))} placeholder="Nombre empresa" />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Sector*</label>
                <select
                  required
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
                <label className="text-sm text-muted-foreground mb-1 block">Tamaño empresa*</label>
                <select
                  required
                  value={contacto.tamano}
                  onChange={e => setContacto(p => ({ ...p, tamano: e.target.value }))}
                  className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground"
                >
                  <option value="">Seleccionar</option>
                  {TAMANOS.map(t => <option key={t} value={t}>{t} empleados</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Teléfono</label>
                <Input value={contacto.telefono} onChange={e => setContacto(p => ({ ...p, telefono: e.target.value }))} placeholder="+57 300 000 0000" />
              </div>
            </div>
            <Button type="submit" className="w-full" size="lg" disabled={saving}>
              {saving ? 'Guardando...' : 'Revelar mi radar_'}
            </Button>
          </form>
        </div>
      </div>
    );
  }

  // RESULTADO PHASE
  if (phase === 'resultado' && scores) {
    const insights = generateInsights();
    const recomendados = getProgramasRecomendados(scores.dimensiones);

    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-border px-6 py-4">
          <div className="max-w-5xl mx-auto flex items-center justify-between">
            <Logo size="md" linkTo="/" />
            <Button variant="outline" size="sm" onClick={() => navigate('/registro')}>
              Registrarme para guardar historial
            </Button>
          </div>
        </header>

        <main className="max-w-5xl mx-auto p-6 space-y-8">
          {/* Score general */}
          <div className="text-center">
            <h2 className="font-heading text-3xl font-extrabold text-foreground mb-2">Tu Diagnóstico de Madurez Digital</h2>
            <p className="text-muted-foreground mb-8">{contacto.empresa} • {contacto.sector}</p>

            <div className="relative inline-flex">
              <ScoreRing score={scores.overall} size={200} strokeWidth={12} />
            </div>
            <div className="mt-4">
              <span className={`inline-block px-4 py-1.5 rounded-full text-sm font-bold bg-${getNivelColor(scores.nivel)}/20 text-${getNivelColor(scores.nivel)}`}>
                Nivel: {scores.nivel}
              </span>
            </div>
          </div>

          {/* Radar */}
          <div className="rounded-lg bg-card p-6 border border-border">
            <h3 className="font-heading text-lg font-bold text-foreground mb-4">Radar de Madurez</h3>
            <RadarChart scores={scores.dimensiones} />
          </div>

          {/* Dimension cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {Object.entries(DIMENSIONES).map(([key, dim]) => (
              <DimensionCard
                key={key}
                icon={dim.icon}
                nombre={dim.nombre}
                score={scores.dimensiones[key]}
                accentColor={dim.color}
              />
            ))}
          </div>

          {/* Insights */}
          <div className="rounded-lg bg-card p-6 border border-border">
            <h3 className="font-heading text-lg font-bold text-foreground mb-4">Insights clave</h3>
            <div className="space-y-4">
              {insights.map((ins, i) => (
                <InsightItem key={i} type={ins.type} text={ins.text} />
              ))}
            </div>
          </div>

          {/* Programas recomendados */}
          <div>
            <h3 className="font-heading text-lg font-bold text-foreground mb-4">Programas BeTek recomendados</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {recomendados.map(p => (
                <ProgramCard key={p.id} programa={p} />
              ))}
            </div>
          </div>

          {/* Cotizador */}
          <div className="rounded-lg bg-card p-6 border border-border">
            <Cotizador programasRecomendados={recomendados} />
          </div>

          {/* CTA */}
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
