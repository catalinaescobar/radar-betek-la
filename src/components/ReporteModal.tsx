import { useEffect } from 'react';
import { X, Printer } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { RadarChart } from '@/components/RadarChart';
import { RadarChartCiber } from '@/components/RadarChartCiber';

export interface ReporteModalProps {
  open: boolean;
  onClose: () => void;
  tipo: 'ia' | 'ciber';
  empresa: string;
  respondiente: string;
  fecha: string;
  scoreTotal: number;
  nivel: string;
  scores: Record<string, number>;
  dimensiones: Array<{ codigo: string; nombre: string }>;
}

const COLOR_IA = '#6C46EB';
const COLOR_CIBER = '#0E4D7B';

const NIVEL_COLORS: Record<string, string> = {
  // IA
  'IA Ausente': '#C0392B',
  'IA Explorando': '#D4700A',
  'IA Adoptando': '#2980B9',
  'IA Liderando': '#1A6B4A',
  // Ciber
  Expuesto: '#C0392B',
  Consciente: '#D4700A',
  Organizado: '#2980B9',
  Resiliente: '#1A6B4A',
};

export function ReporteModal({
  open,
  onClose,
  tipo,
  empresa,
  respondiente,
  fecha,
  scoreTotal,
  nivel,
  scores,
  dimensiones,
}: ReporteModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const color = tipo === 'ia' ? COLOR_IA : COLOR_CIBER;
  const nivelColor = NIVEL_COLORS[nivel] ?? color;
  const titulo = tipo === 'ia' ? 'Reporte · Radar IA' : 'Reporte · Radar Ciber';

  return (
    <div
      className="reporte-modal-backdrop fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start sm:items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="reporte-print-container reporte-modal-content relative w-full max-w-3xl bg-white text-slate-900 rounded-xl shadow-2xl my-8"
        onClick={(e) => e.stopPropagation()}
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
                {titulo}
              </div>
            </div>
          </div>

          {/* Identificación */}
          <div className="space-y-1 text-sm text-slate-600 mb-6">
            <div>
              <span className="font-semibold text-slate-800">Empresa:</span> {empresa || '—'}
            </div>
            <div>
              <span className="font-semibold text-slate-800">Responsable:</span>{' '}
              {respondiente || '—'}
            </div>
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
              <div className="font-extrabold leading-none" style={{ color, fontSize: 48 }}>
                {scoreTotal}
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
                {nivel || '—'}
              </span>
            </div>
          </div>

          {/* Radar chart */}
          <div className="reporte-radar-chart mb-8" style={{ height: 360 }}>
            <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-2 text-center">
              Radar por dimensión
            </div>
            <div className="bg-[#04080F] rounded-lg p-4" style={{ height: 320 }}>
              {tipo === 'ia' ? (
                <RadarChart scores={scores} />
              ) : (
                <RadarChartCiber scores={scores} />
              )}
            </div>
          </div>

          {/* Scores por dimensión */}
          <div className="mb-8">
            <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-3">
              Scores por dimensión
            </div>
            <div className="space-y-2">
              {dimensiones.map((d) => {
                const score = scores[d.codigo] ?? 0;
                return (
                  <div
                    key={d.codigo}
                    className="reporte-scores-dimension flex items-center justify-between gap-4 py-2 border-b border-dotted border-slate-300"
                  >
                    <span className="text-sm text-slate-700">
                      <span className="font-semibold text-slate-500 mr-2">{d.codigo}</span>
                      {d.nombre}
                    </span>
                    <span className="text-sm font-bold tabular-nums" style={{ color }}>
                      {score}/100
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Botón imprimir */}
          <button
            type="button"
            onClick={() => window.print()}
            className="reporte-print-btn w-full inline-flex items-center justify-center gap-2 py-3 rounded-md text-white font-semibold hover:opacity-90 transition-opacity"
            style={{ backgroundColor: color }}
          >
            <Printer className="h-4 w-4" />
            Imprimir / Guardar PDF
          </button>
        </div>
      </div>
    </div>
  );
}

export default ReporteModal;
