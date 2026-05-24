import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Logo } from '@/components/Logo';
import { AppFooter } from '@/components/AppFooter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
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
import { trackGA } from '@/lib/gtag';

interface DatosRespondiente {
  nombre: string;
  email: string;
  cargo: string;
}

const TOTAL_PASOS = 1 + DIMENSIONES_CIBER.length; // 0 datos + 6 dimensiones
const POLICY_URL =
  'https://beteksolutions-my.sharepoint.com/:b:/g/personal/direccion_betek_la/IQCIhM1fk4ztTJH_BeGFeS3pAVyKV4kHI3G1kQjBXt6BTGA?e=Ph5BYj';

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
  const [paso, setPaso] = useState(0); // 0 = datos, 1..6 = dimensiones, 7 = resultados
  const [datos, setDatos] = useState<DatosRespondiente>({ nombre: '', email: '', cargo: '' });
  const [aceptaPolitica, setAceptaPolitica] = useState(false);
  const [respuestas, setRespuestas] = useState<Record<string, number>>({});
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultadoId, setResultadoId] = useState<string | null>(null);

  // Shuffle estable por sesión — orden generado una sola vez (lazy init)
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

  const setRespuesta = (codigo: string, score: number) => {
    setRespuestas((prev) => ({ ...prev, [codigo]: score }));
  };

  const validarDatos = (): string | null => {
    if (!datos.nombre.trim()) return 'Ingresa tu nombre.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.email.trim())) return 'Email no válido.';
    if (!datos.cargo.trim()) return 'Ingresa tu cargo.';
    if (!aceptaPolitica) return 'Debes aceptar la política de tratamiento de datos.';
    return null;
  };

  const dimensionActual = paso >= 1 && paso <= DIMENSIONES_CIBER.length
    ? DIMENSIONES_CIBER[paso - 1]
    : null;

  const preguntasDimension = dimensionActual
    ? PREGUNTAS_CIBER_ORG.filter((p) => p.dimension === dimensionActual.codigo)
    : [];

  const todasRespondidasDimension = preguntasDimension.every(
    (p) => respuestas[p.codigo] !== undefined,
  );

  const irSiguiente = async () => {
    setError(null);
    if (paso === 0) {
      const err = validarDatos();
      if (err) { setError(err); return; }
      setPaso(1);
      return;
    }
    if (!todasRespondidasDimension) {
      setError('Responde todas las preguntas para continuar.');
      return;
    }
    if (paso < TOTAL_PASOS - 1) {
      setPaso(paso + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    // Último paso de dimensiones → calcular y guardar
    await guardar();
  };

  const guardar = async () => {
    setGuardando(true);
    setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const creado_por = session?.user.id ?? null;

      // empresa_id si el usuario está autenticado y tiene perfil
      let empresa_id: string | null = null;
      if (creado_por) {
        const { data: perfil } = await supabase
          .from('perfiles')
          .select('empresa_id')
          .eq('id', creado_por)
          .maybeSingle();
        empresa_id = perfil?.empresa_id ?? null;
      }

      const finalScores = calcularScoresCiber(respuestas);
      const finalNivel = getNivelCiber(finalScores.overall);

      const { data, error: insertError } = await supabase
        .from('ciber_diagnosticos_org' as any)
        .insert({
          empresa_id,
          creado_por,
          email_respondiente: datos.email.trim(),
          nombre_respondiente: datos.nombre.trim(),
          respuestas,
          scores: finalScores,
          nivel: finalNivel,
        } as any)
        .select('id')
        .single();

      if (insertError) throw insertError;

      setResultadoId((data as any)?.id ?? null);
      trackGA('completar_diagnostico_ciber_org', {
        nivel: finalNivel,
        score: finalScores.overall,
      });
      setPaso(TOTAL_PASOS); // resultados
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e: any) {
      setError(e?.message || 'No pudimos guardar tu diagnóstico. Intenta de nuevo.');
    } finally {
      setGuardando(false);
    }
  };

  useEffect(() => {
    trackGA('iniciar_diagnostico_ciber_org', {});
  }, []);

  const enResultados = paso === TOTAL_PASOS;
  const progresoPct = enResultados
    ? 100
    : Math.round(((paso) / (TOTAL_PASOS - 1)) * 100);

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
        {!enResultados && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2 text-xs text-muted-foreground">
              <span>
                {paso === 0
                  ? 'Datos del respondiente'
                  : `Dimensión ${paso} de ${DIMENSIONES_CIBER.length} · ${dimensionActual?.nombre}`}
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

        {/* Paso 0 — datos del respondiente */}
        {paso === 0 && (
          <section className="rounded-xl border border-border bg-card p-6 md:p-8 space-y-5">
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold mb-2">
                Diagnóstico Organizacional de Ciberseguridad
              </h1>
              <p className="text-sm text-muted-foreground">
                24 preguntas · ~10 minutos · 6 dimensiones de madurez en ciberseguridad e IA segura.
              </p>
            </div>
            <div className="grid gap-4">
              <div>
                <Label htmlFor="nombre">Nombre completo</Label>
                <Input
                  id="nombre"
                  value={datos.nombre}
                  onChange={(e) => setDatos({ ...datos, nombre: e.target.value })}
                  placeholder="Tu nombre"
                />
              </div>
              <div>
                <Label htmlFor="email">Email corporativo</Label>
                <Input
                  id="email"
                  type="email"
                  value={datos.email}
                  onChange={(e) => setDatos({ ...datos, email: e.target.value })}
                  placeholder="tu@empresa.com"
                />
              </div>
              <div>
                <Label htmlFor="cargo">Cargo</Label>
                <Input
                  id="cargo"
                  value={datos.cargo}
                  onChange={(e) => setDatos({ ...datos, cargo: e.target.value })}
                  placeholder="Ej: CIO, Gerente IT, Líder de Seguridad"
                />
              </div>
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
            <div className="flex justify-end">
              <Button
                onClick={irSiguiente}
                style={{ background: COLOR_PRIMARIO_CIBER }}
                className="text-white hover:opacity-90"
              >
                Empezar diagnóstico_
              </Button>
            </div>
          </section>
        )}

        {/* Pasos 1..6 — preguntas por dimensión */}
        {paso >= 1 && paso <= DIMENSIONES_CIBER.length && dimensionActual && (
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
                {guardando
                  ? 'Calculando…'
                  : paso === DIMENSIONES_CIBER.length
                    ? 'Ver resultados →'
                    : 'Siguiente →'}
              </Button>
            </div>
          </section>
        )}

        {/* Resultados */}
        {enResultados && (
          <ResultadosCiber
            scores={scores}
            nivel={nivel}
            datos={datos}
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
  datos,
  navigate,
  resultadoId,
}: {
  scores: Record<string, number>;
  nivel: string;
  datos: DatosRespondiente;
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

      <div className="rounded-xl border p-6"
        style={{ borderColor: `${COLOR_PRIMARIO_CIBER}55`, backgroundColor: `${COLOR_PRIMARIO_CIBER}10` }}>
        <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: COLOR_PRIMARIO_CIBER }}>
          Tu prioridad de acción
        </p>
        <h3 className="text-lg font-extrabold mb-3">Brechas más relevantes</h3>
        <ul className="space-y-2">
          {brechas.map((b) => (
            <li key={b.codigo} className="flex items-start gap-3 text-sm">
              <span className="text-xl">{b.icon}</span>
              <span>
                <strong>{b.nombre}</strong> · {b.score}/100 — la dimensión con menor consolidación en tu organización.
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-xl border border-border bg-card p-6 md:p-8 text-center">
        <p className="text-sm text-muted-foreground mb-2">Recomendación BeTek para {datos.nombre || 'tu equipo'}</p>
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
