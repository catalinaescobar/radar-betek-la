import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Logo } from '@/components/Logo';
import { AppFooter } from '@/components/AppFooter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadarChartCiber } from '@/components/RadarChartCiber';
import { ScoreRing } from '@/components/ScoreRing';
import { PREGUNTAS_CIBER_ORG, type OpcionCiber } from '@/data/preguntasCiberOrg';
import {
  DIMENSIONES_CIBER,
  calcularScoresCiber,
  getNivelCiber,
  DESCRIPCIONES_NIVEL_CIBER,
  COLORES_NIVEL_CIBER,
  COLOR_PRIMARIO_CIBER,
  recomendarFormacionCiber,
} from '@/utils/scoringCiber';
import { RECOMENDACIONES_CIBER } from '@/data/recomendacionesCiber';

interface DatosGate {
  email: string;
  numEmpleados: string;
}

const POLICY_URL =
  'https://beteksolutions-my.sharepoint.com/:b:/g/personal/direccion_betek_la/IQCIhM1fk4ztTJH_BeGFeS3pAVyKV4kHI3G1kQjBXt6BTGA?e=Ph5BYj';

const NUM_DIMENSIONES = DIMENSIONES_CIBER.length; // 6
const PASO_GATE = 0;
const PASO_RESULTADOS = NUM_DIMENSIONES + 1; // 7

// Para tracking GA4
const NOMBRE_PASO_GA: Record<string, string> = {
  CS: 'cultura_seguridad',
  LG: 'liderazgo_gobernanza',
  GA: 'gestion_accesos',
  RI: 'respuesta_incidentes',
  SA: 'seguridad_ia',
  FC: 'formacion_continua',
};

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

function ga(event: string, params?: Record<string, unknown>) {
  try {
    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag('event', event, params || {});
    }
  } catch {
    /* no-op */
  }
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export default function DiagnosticoCiberPage() {
  const navigate = useNavigate();
  // paso 0 gate · 1..6 dimensiones · 7 resultados
  const [paso, setPaso] = useState(PASO_GATE);
  const [leadOrgId, setLeadOrgId] = useState<string | null>(null);
  const [respuestas, setRespuestas] = useState<Record<string, number>>({});
  const [gate, setGate] = useState<DatosGate>({ email: '', numEmpleados: '' });
  const [aceptaPolitica, setAceptaPolitica] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultadoId, setResultadoId] = useState<string | null>(null);
  const [completado, setCompletado] = useState(false);

  const [opcionesShuffled] = useState<Record<string, OpcionCiber[]>>(() =>
    PREGUNTAS_CIBER_ORG.reduce(
      (acc, q) => {
        acc[q.codigo] = shuffle(q.opciones);
        return acc;
      },
      {} as Record<string, OpcionCiber[]>,
    ),
  );

  const scores = useMemo(() => calcularScoresCiber(respuestas), [respuestas]);
  const nivel = useMemo(() => getNivelCiber(scores.overall), [scores.overall]);

  const dimensionActual = paso >= 1 && paso <= NUM_DIMENSIONES
    ? DIMENSIONES_CIBER[paso - 1]
    : null;

  const preguntasDimension = dimensionActual
    ? PREGUNTAS_CIBER_ORG.filter((p) => p.dimension === dimensionActual.codigo)
    : [];

  const todasRespondidasDimension = preguntasDimension.every(
    (p) => respuestas[p.codigo] !== undefined,
  );

  const setRespuesta = (codigo: string, score: number) => {
    setRespuestas((prev) => ({ ...prev, [codigo]: score }));
  };

  // ── GA4: iniciar al montar
  useEffect(() => {
    try { localStorage.setItem('ciber_inicio', Date.now().toString()); } catch { /* */ }
    ga('ciber_diagnostico_iniciado', { timestamp_inicio: Date.now() });
  }, []);

  // ── GA4: trackear paso al cambiar dimensión
  useEffect(() => {
    if (paso >= 1 && paso <= NUM_DIMENSIONES) {
      const dim = DIMENSIONES_CIBER[paso - 1];
      ga('ciber_diagnostico_paso', {
        paso_numero: paso,
        paso_nombre: NOMBRE_PASO_GA[dim.codigo] ?? dim.codigo.toLowerCase(),
        total_pasos: NUM_DIMENSIONES,
      });
    } else if (paso === PASO_GATE) {
      const inicio = parseInt(localStorage.getItem('ciber_inicio') || '0', 10);
      ga('ciber_gate_visualizado', {
        tiempo_hasta_gate_segundos: inicio > 0 ? Math.round((Date.now() - inicio) / 1000) : null,
      });
    }
  }, [paso]);

  // ── GA4: abandono
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (!completado && paso > 0 && paso < PASO_RESULTADOS) {
        const inicio = parseInt(localStorage.getItem('ciber_inicio') || '0', 10);
        ga('ciber_diagnostico_abandonado', {
          ultimo_paso_visto: paso,
          tiempo_en_sitio_segundos: inicio > 0 ? Math.round((Date.now() - inicio) / 1000) : null,
          transport_type: 'beacon',
        });
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [paso, completado]);

  const empleadosNum = parseInt(gate.numEmpleados, 10);
  const empleadosValido = Number.isFinite(empleadosNum) && empleadosNum >= 1;

  const validarGate = (): string | null => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gate.email.trim())) return 'Email no válido.';
    if (!empleadosValido) return 'Ingresa el número de empleados.';
    if (!aceptaPolitica) return 'Debes aceptar la política de tratamiento de datos.';
    return null;
  };

  const gateValido =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gate.email.trim()) &&
    empleadosValido &&
    aceptaPolitica;

  // Gate inicial: captura lead y avanza a la primera dimensión.
  const enviarGate = async () => {
    setError(null);
    const err = validarGate();
    if (err) { setError(err); return; }
    setGuardando(true);
    try {
      const { data, error: leadErr } = await supabase.functions.invoke('lead-org-upsert', {
        body: {
          email: gate.email.trim().toLowerCase(),
          tipo: 'ciber',
          num_empleados: empleadosNum,
        },
      });
      if (!leadErr && (data as { id?: string } | null)?.id) {
        setLeadOrgId((data as { id: string }).id);
      }
    } catch (e) {
      console.warn('lead-org-upsert (ciber insert) failed:', e);
    }
    ga('ciber_lead_capturado', { paso_donde_se_pidio: 0 });
    setGuardando(false);
    setPaso(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };


  // Finalizar: tras responder las 6 dimensiones, guarda diagnóstico + envía email.
  const finalizarDiagnostico = async () => {
    setError(null);
    setGuardando(true);
    try {
      const finalScores = calcularScoresCiber(respuestas);
      const finalNivel = getNivelCiber(finalScores.overall);
      const newId = crypto.randomUUID();

      const { error: insertError } = await supabase
        .from('ciber_diagnosticos_org' as any)
        .insert({
          id: newId,
          empresa_id: null,
          creado_por: null,
          nombre_respondiente: gate.email.trim().toLowerCase().split('@')[0] || 'Anónimo',
          email_respondiente: gate.email.trim().toLowerCase(),
          cargo_respondiente: null,
          empresa_nombre: null,
          respuestas,
          scores: finalScores,
          nivel: finalNivel,
        } as any);

      if (insertError) throw insertError;
      setResultadoId(newId);

      // Actualizar lead con score/nivel (best-effort)
      if (leadOrgId) {
        try {
          await supabase.functions.invoke('lead-org-upsert', {
            body: { id: leadOrgId, score: finalScores.overall, nivel: finalNivel },
          });
        } catch (e) {
          console.warn('lead-org-upsert (ciber update) failed:', e);
        }
      }

      const inicio = parseInt(localStorage.getItem('ciber_inicio') || '0', 10);
      const tiempo = inicio > 0 ? Math.round((Date.now() - inicio) / 1000) : null;
      ga('ciber_diagnostico_completado', {
        score_general: finalScores.overall,
        nivel: finalNivel,
        tiempo_total_segundos: tiempo,
      });
      ga('ciber_reporte_visualizado', {
        nivel: finalNivel,
        score_general: finalScores.overall,
      });

      // Email (best-effort)
      try {
        const dimensiones = DIMENSIONES_CIBER.map((d) => ({
          codigo: d.codigo,
          nombre: d.nombre,
          score: finalScores[d.codigo] ?? 0,
        }));
        const debiles = [...dimensiones].sort((a, b) => a.score - b.score).slice(0, 2);
        const recomendaciones = debiles.map((d) => ({
          codigo: d.codigo,
          nombre: d.nombre,
          score: d.score,
          items: RECOMENDACIONES_CIBER[d.codigo]?.[finalNivel] ?? [],
        }));
        const idempotencyKey = `diag-ciber-${gate.email.trim().toLowerCase()}-${Math.floor(Date.now() / 1000)}`;
        await supabase.functions.invoke('send-diagnostico-ciber-email', {
          body: {
            recipientEmail: gate.email.trim(),
            idempotencyKey,
            templateData: {
              nombre: gate.email.trim().toLowerCase().split('@')[0] || 'Colaborador',
              scoreGeneral: finalScores.overall,
              nivel: finalNivel,
              nivelFrase: DESCRIPCIONES_NIVEL_CIBER[finalNivel] ?? '',
              dimensiones,
              recomendaciones,
              diagId: newId,
              resultadosUrl: `${window.location.origin}/diagnostico-ciber${newId ? `?resultado=${newId}` : ''}`,
            },
          },
        });
      } catch (mailErr) {
        console.warn('No se pudo enviar email de resultados Ciber:', mailErr);
      }

      setCompletado(true);
      setPaso(PASO_RESULTADOS);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e: any) {
      setError(e?.message || 'No pudimos guardar tu diagnóstico. Intenta de nuevo.');
    } finally {
      setGuardando(false);
    }
  };

  const irSiguiente = () => {
    setError(null);
    if (paso >= 1 && paso <= NUM_DIMENSIONES) {
      if (!todasRespondidasDimension) {
        setError('Responde todas las preguntas para continuar.');
        return;
      }
      if (paso === NUM_DIMENSIONES) {
        finalizarDiagnostico();
        return;
      }
      setPaso(paso + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const enResultados = paso === PASO_RESULTADOS;
  const enGate = paso === PASO_GATE;
  const progresoPct = enResultados
    ? 100
    : Math.round((Math.min(paso, NUM_DIMENSIONES) / NUM_DIMENSIONES) * 100);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-border/50">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <a href="/"><Logo size="sm" /></a>
          <span
            className="hidden md:inline-flex items-center gap-2 text-xs font-medium px-3 py-1 rounded-full text-white"
            style={{ backgroundColor: COLOR_PRIMARIO_CIBER }}
          >
            🔒 Radar Ciber · Diagnóstico Organizacional
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-6 py-10">
        {!enResultados && !enGate && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2 text-xs text-muted-foreground">
              <span>
                {`Dimensión ${paso} de ${NUM_DIMENSIONES} · ${dimensionActual?.nombre}`}
              </span>
              <span>{progresoPct}%</span>
            </div>
            <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${progresoPct}%`, background: COLOR_PRIMARIO_CIBER }}
              />
            </div>
          </div>
        )}

        {/* Pasos 1..6 — preguntas */}
        {paso >= 1 && paso <= NUM_DIMENSIONES && dimensionActual && (
          <section className="space-y-6">
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-2xl">{dimensionActual.icon}</span>
                <h2 className="text-xl font-extrabold">{dimensionActual.nombre}</h2>
              </div>
              <p className="text-sm text-muted-foreground">
                4 preguntas. Elige la opción que mejor describe la realidad actual de tu empresa.
              </p>
            </div>

            {preguntasDimension.map((p, idx) => {
              const opciones = opcionesShuffled[p.codigo];
              const seleccion = respuestas[p.codigo];
              return (
                <div key={p.codigo} className="rounded-xl border border-border bg-card p-6 space-y-4">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: COLOR_PRIMARIO_CIBER }}>
                      Pregunta {idx + 1} de {preguntasDimension.length}
                    </div>
                    <h3 className="text-base font-bold mb-1">{p.titulo}</h3>
                    <p className="text-sm text-muted-foreground">{p.pregunta}</p>
                  </div>
                  <div className="space-y-2">
                    {opciones.map((opcion) => {
                      const selected = seleccion === opcion.score;
                      return (
                        <label
                          key={`${p.codigo}-${opcion.score}`}
                          className={`flex items-start gap-3 cursor-pointer rounded-lg border p-4 transition-colors ${
                            selected
                              ? 'border-transparent text-foreground'
                              : 'border-border hover:bg-muted/50'
                          }`}
                          style={selected ? {
                            backgroundColor: `${COLOR_PRIMARIO_CIBER}26`,
                            borderColor: COLOR_PRIMARIO_CIBER,
                          } : undefined}
                        >
                          <input
                            type="radio"
                            name={p.codigo}
                            value={opcion.score}
                            checked={selected}
                            onChange={() => setRespuesta(p.codigo, opcion.score)}
                            className="mt-1"
                            style={selected ? { accentColor: COLOR_PRIMARIO_CIBER } : undefined}
                          />
                          <span className="text-sm leading-relaxed">{opcion.texto}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {error && <p className="text-sm text-destructive">{error}</p>}

            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                disabled={paso === 1}
                onClick={() => {
                  setError(null);
                  setPaso(paso - 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                ← Anterior
              </Button>
              <Button
                onClick={irSiguiente}
                disabled={guardando}
                style={{ background: COLOR_PRIMARIO_CIBER }}
                className="text-white hover:opacity-90"
              >
                {paso === NUM_DIMENSIONES ? (guardando ? 'Guardando…' : 'Ver resultados →') : 'Siguiente →'}
              </Button>
            </div>
          </section>
        )}

        {/* Paso 0 — Gate (capturar datos antes de comenzar) */}
        {enGate && (
          <section className="rounded-xl border border-border bg-card p-6 md:p-8 space-y-5">
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold mb-2">
                Diagnóstico Organizacional de Ciberseguridad
              </h1>
              <p className="text-sm text-muted-foreground">
                Conoce el nivel de madurez en ciberseguridad de tu organización en 10 minutos.
              </p>
            </div>
            <div className="grid gap-4">
              <div>
                <Label htmlFor="email">Correo corporativo</Label>
                <Input
                  id="email"
                  type="email"
                  value={gate.email}
                  onChange={(e) => setGate({ ...gate, email: e.target.value })}
                  placeholder="tu@empresa.com"
                  autoFocus
                />
              </div>
              <div>
                <Label htmlFor="num_empleados">Número de empleados</Label>
                <Input
                  id="num_empleados"
                  type="number"
                  min={1}
                  value={gate.numEmpleados}
                  onChange={(e) => setGate({ ...gate, numEmpleados: e.target.value.replace(/[^\d]/g, '') })}
                  placeholder="Ej: 50"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Ingresa tu correo para recibir tu resultado al finalizar.
              </p>
              <label className="flex items-start gap-3 text-sm text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={aceptaPolitica}
                  onChange={(e) => setAceptaPolitica(e.target.checked)}
                />
                <span>
                  Acepto la{' '}
                  <a
                    href={POLICY_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline text-foreground"
                  >
                    política de tratamiento de datos
                  </a>{' '}
                  de BeTek.
                </span>
              </label>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex items-center justify-end">
              <Button
                onClick={enviarGate}
                disabled={!gateValido || guardando}
                style={{ background: COLOR_PRIMARIO_CIBER }}
                className="text-white hover:opacity-90"
              >
                {guardando ? 'Guardando…' : 'Comenzar diagnóstico →'}
              </Button>
            </div>
          </section>
        )}

        {/* Resultados */}
        {enResultados && (
          <ResultadosCiber
            scores={scores}
            nivel={nivel}
            nombre={gate.email.trim().toLowerCase().split('@')[0] || 'Colaborador'}
            navigate={navigate}
            resultadoId={resultadoId}
          />
        )}
      </main>

      <AppFooter />
    </div>
  );
}

function ResultadosCiber({
  scores,
  nivel,
  nombre,
  navigate,
  resultadoId,
}: {
  scores: Record<string, number>;
  nivel: string;
  nombre: string;
  navigate: ReturnType<typeof useNavigate>;
  resultadoId: string | null;
}) {
  const colorNivel = COLORES_NIVEL_CIBER[nivel] ?? COLOR_PRIMARIO_CIBER;
  const brechas = useMemo(() => {
    return DIMENSIONES_CIBER
      .map((d) => ({ ...d, score: scores[d.codigo] ?? 0 }))
      .sort((a, b) => a.score - b.score)
      .slice(0, 2);
  }, [scores]);

  const formacion = recomendarFormacionCiber(scores);

  return (
    <section className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-6 md:p-8 text-center">
        <p className="text-sm text-muted-foreground mb-2">Tu nivel de madurez en ciberseguridad</p>
        <ScoreRing score={scores.overall} size={180} strokeWidth={10} />
        <div className="mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-white text-sm font-bold"
          style={{ backgroundColor: colorNivel }}>
          {nivel}
        </div>
        <p className="text-sm text-muted-foreground max-w-xl mx-auto mt-4">
          {DESCRIPCIONES_NIVEL_CIBER[nivel]}
        </p>

        {/* Escala de madurez */}
        <div className="mt-8 max-w-2xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 text-left">
            Escala de madurez ciber
          </p>
          <div className="flex items-center gap-2 flex-wrap justify-center">
            {(['Expuesto', 'Consciente', 'Organizado', 'Resiliente'] as const).map((n, idx) => {
              const currentIdx = ['Expuesto', 'Consciente', 'Organizado', 'Resiliente'].indexOf(nivel);
              const isCurrent = n === nivel;
              const isPast = idx < currentIdx;
              const color = COLORES_NIVEL_CIBER[n];
              const rangos = ['0–30', '31–55', '56–75', '76–100'];
              let pillStyle: React.CSSProperties = {};
              let textCls = 'text-muted-foreground';
              if (isCurrent) {
                pillStyle = { backgroundColor: color, color: '#fff', borderColor: color };
                textCls = 'text-white';
              } else if (isPast) {
                pillStyle = { backgroundColor: `${color}22`, color, borderColor: `${color}55` };
                textCls = '';
              } else {
                pillStyle = { backgroundColor: 'transparent', borderColor: 'hsl(var(--border))' };
              }
              return (
                <div key={n} className="flex items-center gap-2">
                  <div
                    className={`px-3 py-1.5 rounded-full border text-xs font-bold flex flex-col items-center min-w-[88px] ${textCls}`}
                    style={pillStyle}
                  >
                    <span>{n}</span>
                    <span className="text-[10px] font-medium opacity-80">{rangos[idx]}</span>
                  </div>
                  {idx < 3 && <span className="text-muted-foreground text-xs">→</span>}
                </div>
              );
            })}
          </div>
          <p className="text-sm text-muted-foreground mt-4 text-left">
            Tu empresa está en el nivel <strong style={{ color: colorNivel }}>{nivel}</strong>. {DESCRIPCIONES_NIVEL_CIBER[nivel]}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="font-bold mb-4">Radar de 6 dimensiones</h3>
        <RadarChartCiber scores={scores} />
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-6">
          {DIMENSIONES_CIBER.map((d) => (
            <div key={d.codigo} className="rounded-lg border border-border p-3">
              <div className="flex items-center gap-2 mb-1">
                <span>{d.icon}</span>
                <span className="text-xs font-bold">{d.nombre}</span>
              </div>
              <div className="text-2xl font-extrabold">{scores[d.codigo] ?? 0}</div>
              <div className="h-1.5 bg-muted rounded-full overflow-hidden mt-2">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${scores[d.codigo] ?? 0}%`, backgroundColor: COLOR_PRIMARIO_CIBER }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <h3 className="text-xl font-extrabold mb-1">Plan de acción prioritario</h3>
          <p className="text-sm text-muted-foreground">
            Basado en tu nivel <strong className="text-foreground">{nivel}</strong> y tus dos áreas con mayor oportunidad de mejora:
          </p>
        </div>
        {brechas.map((b) => {
          const recs = RECOMENDACIONES_CIBER[b.codigo]?.[nivel] ?? [];
          return (
            <div key={b.codigo} className="rounded-xl border border-border bg-card overflow-hidden">
              <div
                className="flex items-center justify-between px-5 py-3 text-white"
                style={{ backgroundColor: COLOR_PRIMARIO_CIBER }}
              >
                <span className="font-bold flex items-center gap-2">
                  <span>{b.icon}</span> {b.nombre}
                </span>
                <span className="text-sm font-extrabold">{b.score}/100</span>
              </div>
              <ul className="p-5 space-y-3">
                {recs.map((rec, i) => (
                  <li key={i} className="flex gap-3 text-sm leading-relaxed">
                    <span style={{ color: COLOR_PRIMARIO_CIBER }} className="font-bold mt-0.5">•</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-border bg-card p-6 md:p-8 text-center">
        <p className="text-sm text-muted-foreground mb-2">Recomendación BeTek para {nombre || 'tu equipo'}</p>
        <h3 className="text-xl font-extrabold mb-2">{formacion.titulo}</h3>
        <p className="text-sm text-muted-foreground max-w-xl mx-auto mb-5">{formacion.publico}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button
            onClick={() => navigate('/cursos')}
            style={{ background: COLOR_PRIMARIO_CIBER }}
            className="text-white hover:opacity-90"
          >
            Ver programas de ciberseguridad_
          </Button>
          <Button variant="outline" onClick={() => navigate('/contacto')}>
            Hablar con un asesor
          </Button>
        </div>
        {resultadoId && (
          <p className="text-[11px] text-muted-foreground mt-4">ID: {resultadoId}</p>
        )}
      </div>
    </section>
  );
}
