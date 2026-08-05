import { useEffect } from 'react';
import { X, Printer } from 'lucide-react';
import {
  Radar,
  RadarChart as RechartsRadar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from 'recharts';
import { Logo } from '@/components/Logo';
import { DIMENSIONES_IND, getNivelInd } from '@/data/diagnostico-individual';
import {
  RECOMENDACIONES_INDIVIDUAL,
  getNivelDimension,
  getDimensionKey,
} from '@/data/recomendacionesIndividual';

const COLOR_IA = '#6C46EB';

const NIVEL_COLORS: Record<string, string> = {
  Novato: '#C0392B',
  Explorador: '#D4700A',
  'Usuario efectivo': '#2980B9',
  'Colaborador avanzado': '#6C46EB',
  'Referente (AI Fluent)': '#1A6B4A',
};

const INSIGHTS_INCOMODOS: Record<string, string> = {
  DEL: 'No tienes claro cuándo involucrar a la IA y cuándo no. Eso puede llevarte a usarla para todo y perder criterio propio, o a no usarla cuando podría ahorrarte horas.',
  DES: 'La calidad de lo que te da la IA depende directamente de cómo le pides las cosas. Si tus instrucciones son vagas, los resultados también lo son — y probablemente ya estás tomando decisiones basadas en outputs mediocres sin notarlo.',
  DIS: 'Usas IA, pero no la cuestionas suficiente. La IA puede equivocarse, inventar datos y reproducir sesgos — y si no verificas, esos errores llegan a tu trabajo y tus decisiones.',
  DIL: 'Hay riesgos en tu forma de usar IA que probablemente no estás viendo: privacidad de datos, transparencia con tu equipo, cumplimiento. Son puntos ciegos que pueden convertirse en problemas reales.',
};

export interface ReporteIndividualModalProps {
  open: boolean;
  onClose: () => void;
  empresa: string;
  colaborador: string;
  area?: string | null;
  fecha: string;
  scores: Record<string, number>;
}

export function ReporteIndividualModal({
  open,
  onClose,
  empresa,
  colaborador,
  area,
  fecha,
  scores,
}: ReporteIndividualModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const dimScore = (id: string) => Math.round(scores?.[id] ?? 0);
  const overall = Math.round(
    scores?.overall ??
      DIMENSIONES_IND.reduce((acc, d) => acc + dimScore(d.id), 0) / DIMENSIONES_IND.length,
  );
  const nivel = getNivelInd(overall);
  const nivelColor = NIVEL_COLORS[nivel.nivel] ?? COLOR_IA;

  const weakestDim = [...DIMENSIONES_IND].sort((a, b) => dimScore(a.id) - dimScore(b.id))[0];
  const minScore = weakestDim ? dimScore(weakestDim.id) : 0;
  const mostrarPuntoCiego = minScore < 80;

  const recomendacion = weakestDim
    ? RECOMENDACIONES_INDIVIDUAL[getDimensionKey(weakestDim.nombre)]?.[getNivelDimension(minScore)]
    : undefined;

  const radarData = DIMENSIONES_IND.map(d => ({
    dimension: d.nombre,
    score: dimScore(d.id),
  }));

  return (
    <div
      className="reporte-modal-backdrop fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start sm:items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="reporte-print-container reporte-modal-content relative w-full max-w-3xl bg-white text-slate-900 rounded-xl shadow-2xl my-8"
        onClick={e => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="reporte-modal-close-btn absolute top-4 right-4 p-1.5 rounded-md hover:bg-slate-100 text-slate-500"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="p-8">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-6">
            <div className="bg-[#04080F] px-3 py-2 rounded-md">
              <Logo size="sm" linkTo="" showRadar={true} />
            </div>
            <div className="text-right">
              <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                Reporte · Diagnóstico individual IA
              </div>
            </div>
          </div>

          {/* Identificación */}
          <div className="space-y-1 text-sm text-slate-600 mb-6">
            <div>
              <span className="font-semibold text-slate-800">Empresa:</span> {empresa || '—'}
            </div>
            <div>
              <span className="font-semibold text-slate-800">Colaborador:</span> {colaborador || '—'}
            </div>
            {area && (
              <div>
                <span className="font-semibold text-slate-800">Área:</span> {area}
              </div>
            )}
            <div>
              <span className="font-semibold text-slate-800">Fecha:</span> {fecha}
            </div>
          </div>

          {/* Score y nivel */}
          <div className="grid grid-cols-2 gap-6 mb-8 py-6 border-y border-slate-200">
            <div className="text-center">
              <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-2">
                Score global
              </div>
              <div className="font-extrabold leading-none" style={{ color: COLOR_IA, fontSize: 48 }}>
                {overall}
                <span className="text-2xl text-slate-400 font-bold">/100</span>
              </div>
            </div>
            <div className="text-center flex flex-col items-center justify-center">
              <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-2">
                Nivel
              </div>
              <span
                className="inline-flex items-center px-4 py-1.5 rounded-full text-sm font-bold text-white"
                style={{ backgroundColor: nivelColor }}
              >
                {nivel.nivel}
              </span>
              <p className="text-xs text-slate-500 mt-2">{nivel.frase}</p>
            </div>
          </div>

          {/* Radar */}
          <div className="reporte-radar-chart mb-8" style={{ height: 360 }}>
            <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-2 text-center">
              Radar por dimensión
            </div>
            <div className="bg-[#04080F] rounded-lg p-4" style={{ height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <RechartsRadar data={radarData} cx="50%" cy="50%" outerRadius="70%">
                  <PolarGrid stroke="hsl(217, 35%, 15%)" />
                  <PolarAngleAxis
                    dataKey="dimension"
                    tick={{ fill: 'hsl(220, 40%, 95%)', fontSize: 11, fontFamily: 'DM Sans' }}
                  />
                  <PolarRadiusAxis
                    angle={30}
                    domain={[0, 100]}
                    tick={{ fill: 'hsl(215, 30%, 54%)', fontSize: 10 }}
                    axisLine={false}
                  />
                  <Radar
                    name="Score"
                    dataKey="score"
                    stroke="hsl(255, 82%, 60%)"
                    fill="hsl(255, 82%, 60%)"
                    fillOpacity={0.25}
                    strokeWidth={2}
                    isAnimationActive={false}
                  />
                </RechartsRadar>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Scores por dimensión */}
          <div className="mb-8">
            <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-3">
              Scores por dimensión
            </div>
            <div className="space-y-2">
              {DIMENSIONES_IND.map(d => (
                <div
                  key={d.id}
                  className="reporte-scores-dimension flex items-start justify-between gap-4 py-2 border-b border-dotted border-slate-300"
                >
                  <div>
                    <span className="text-sm text-slate-700">
                      <span className="font-semibold text-slate-500 mr-2">{d.id}</span>
                      {d.nombre}
                    </span>
                    <p className="text-xs text-slate-500 mt-0.5 max-w-md">{d.descripcion}</p>
                  </div>
                  <span className="text-sm font-bold tabular-nums" style={{ color: d.color }}>
                    {dimScore(d.id)}/100
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Punto ciego / brecha crítica */}
          <div
            className="reporte-scores-dimension mb-6 rounded-lg p-5"
            style={{
              backgroundColor: '#F6F4FE',
              borderLeft: `4px solid ${weakestDim?.color || COLOR_IA}`,
            }}
          >
            <h3 className="font-bold text-slate-900 mb-2">Brecha crítica · Punto ciego</h3>
            {mostrarPuntoCiego && weakestDim ? (
              <>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {INSIGHTS_INCOMODOS[weakestDim.id]}
                </p>
                <p className="text-xs text-slate-500 mt-3">
                  Dimensión más baja: <strong>{weakestDim.nombre}</strong> — {minScore}/100
                </p>
              </>
            ) : (
              <p className="text-sm text-slate-700 leading-relaxed">
                Las 4 dimensiones están en nivel avanzado o referente. El riesgo ahora no es lo que no
                sabe — es no compartirlo. Esta persona puede ser referente de IA en su equipo.
              </p>
            )}
          </div>

          {/* Recomendaciones */}
          {recomendacion && weakestDim && (
            <div className="reporte-scores-dimension mb-8 rounded-lg border border-slate-200 p-5">
              <h3 className="font-bold text-slate-900 mb-1">
                Cómo mejorar {weakestDim.nombre}
              </h3>
              <p className="text-sm font-medium mb-3" style={{ color: COLOR_IA }}>
                {recomendacion.titulo}
              </p>
              <ol className="space-y-3">
                {recomendacion.pasos.map((paso, i) => (
                  <li key={i} className="flex gap-3">
                    <span
                      className="flex-shrink-0 w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center text-white"
                      style={{ backgroundColor: COLOR_IA }}
                    >
                      {i + 1}
                    </span>
                    <p className="text-sm text-slate-700 leading-relaxed">{paso}</p>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="reporte-print-btn w-full inline-flex items-center justify-center gap-2 py-3 rounded-md text-white font-semibold hover:opacity-90 transition-opacity"
            style={{ backgroundColor: COLOR_IA }}
          >
            <Printer className="h-4 w-4" />
            Descargar PDF / Imprimir
          </button>
        </div>
      </div>
    </div>
  );
}

export default ReporteIndividualModal;
