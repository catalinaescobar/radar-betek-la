import { useState, useRef, useEffect } from 'react';

export const FEATURE_TOOLTIPS: Record<string, string> = {
  diag_org: 'Diagnóstico de 24 preguntas que mide el nivel de preparación para la IA de toda la organización. Lo llena un líder (CEO, RRHH o CTO). Siempre gratis, sin límite de veces.',
  diag_ind: 'Diagnóstico de 12 preguntas adaptadas al rol de cada colaborador. Mide sus habilidades reales en datos, IA y adaptabilidad. El número indica cuántos colaboradores pueden diagnosticarse por año en este plan.',
  radar: 'Gráfica de araña con el score de la empresa en las 6 dimensiones de preparación para la IA. Muestra las fortalezas y brechas críticas de un vistazo.',
  dashboard_area: 'Vista segmentada del nivel de habilidades de cada área o departamento de la empresa. Permite comparar equipos y priorizar formación donde más se necesita.',
  benchmarking: 'Compara el score de tu empresa con el promedio de otras organizaciones del mismo sector. Ideal para entender cómo estás frente a la competencia.',
  reportes: 'Genera reportes profesionales con los resultados del diagnóstico para presentar a junta directiva o al equipo de liderazgo. Disponibles en PDF y PowerPoint.',
  seguimiento: 'Mide si los programas de formación BeTek realmente mejoraron las habilidades del equipo. Compara el diagnóstico antes y después de cada intervención formativa.',
};

export function FeatureTooltip({ featureKey }: { featureKey: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLSpanElement>(null);
  const text = FEATURE_TOOLTIPS[featureKey];

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    document.addEventListener('touchstart', handler);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('touchstart', handler);
    };
  }, [open]);

  // Reposition if overflowing viewport
  useEffect(() => {
    if (!open || !tooltipRef.current) return;
    const el = tooltipRef.current;
    const rect = el.getBoundingClientRect();
    if (rect.right > window.innerWidth - 8) {
      el.style.left = 'auto';
      el.style.right = '0';
      el.style.transform = 'none';
    }
    if (rect.left < 8) {
      el.style.left = '0';
      el.style.right = 'auto';
      el.style.transform = 'none';
    }
  }, [open]);

  if (!text) return null;

  return (
    <span ref={ref} className="relative inline-flex items-center ml-1.5" style={{ position: 'relative' }}>
      <span
        onClick={(e) => { e.stopPropagation(); setOpen(!open); }}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        className="inline-flex items-center justify-center rounded-full cursor-help transition-colors select-none"
        style={{
          width: '16px',
          height: '16px',
          fontSize: '10px',
          fontWeight: 700,
          color: open ? '#6C46EB' : '#6B84A8',
          border: `1px solid ${open ? '#6C46EB' : '#6B84A8'}`,
        }}
      >
        ?
      </span>
      {open && (
        <span
          ref={tooltipRef}
          className="absolute pointer-events-none"
          style={{
            bottom: 'calc(100% + 8px)',
            left: '50%',
            transform: 'translateX(-50%)',
            background: '#1E2D45',
            border: '1px solid rgba(108,70,235,0.3)',
            borderRadius: '8px',
            padding: '8px 12px',
            fontSize: '12px',
            color: '#ECF0F8',
            maxWidth: '220px',
            whiteSpace: 'normal',
            wordWrap: 'break-word',
            lineHeight: 1.5,
            boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
            zIndex: 9999,
          }}
        >
          {text}
        </span>
      )}
    </span>
  );
}
