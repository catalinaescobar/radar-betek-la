interface BadgeCardProps {
  nivel: string;
  score: number;
  fortaleza1?: string;
  fortaleza2?: string;
  pct1?: number;
  pct2?: number;
  scores: { DEL: number; DES: number; DIS: number; DIL: number };
}

const NIVEL_COLORS: Record<string, string> = {
  'Novato': '#ef4444',
  'Explorador': '#f59e0b',
  'Usuario efectivo': '#22c55e',
  'Colaborador avanzado': '#a855f7',
  'Referente (AI Fluent)': '#22c55e',
};

const NIVEL_DESC: Record<string, string> = {
  'Novato': 'Estás dando tus primeros pasos con IA.',
  'Explorador': 'Usas IA, pero de forma intuitiva.',
  'Usuario efectivo': 'Integras IA en tu trabajo de forma consistente.',
  'Colaborador avanzado': 'Trabajas con IA de forma estratégica.',
  'Referente (AI Fluent)': 'Eres referente en colaboración humano-IA.',
};

const DIM_NAMES: Record<string, string> = {
  DEL: 'Delegación',
  DES: 'Descripción',
  DIS: 'Discernimiento',
  DIL: 'Diligencia',
};

function Radar({ scores }: { scores: { DEL: number; DES: number; DIS: number; DIL: number } }) {
  const size = 240;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 78;

  // Order: top, right, bottom, left → DEL, DES, DIS, DIL
  const order: Array<keyof typeof scores> = ['DEL', 'DES', 'DIS', 'DIL'];
  const angles = order.map((_, i) => -Math.PI / 2 + (i * 2 * Math.PI) / 4);

  const point = (value: number, angle: number) => {
    const r = (Math.max(0, Math.min(100, value)) / 100) * radius;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)] as const;
  };

  const dataPoints = order.map((k, i) => point(scores[k] ?? 0, angles[i]));
  const polygon = dataPoints.map(([x, y]) => `${x},${y}`).join(' ');

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* Concentric grid (4 levels) */}
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <polygon
          key={f}
          points={angles
            .map((a) => {
              const r = radius * f;
              return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
            })
            .join(' ')}
          fill="none"
          stroke="#2a2a3e"
          strokeWidth={1}
        />
      ))}
      {/* Axes */}
      {angles.map((a, i) => (
        <line
          key={i}
          x1={cx}
          y1={cy}
          x2={cx + radius * Math.cos(a)}
          y2={cy + radius * Math.sin(a)}
          stroke="#2a2a3e"
          strokeWidth={1}
        />
      ))}
      {/* Data polygon */}
      <polygon points={polygon} fill="#7c3aed" fillOpacity={0.3} stroke="#7c3aed" strokeWidth={2} />
      {/* Vertex dots */}
      {dataPoints.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3.5} fill="#a855f7" stroke="#09090f" strokeWidth={1.5} />
      ))}

      {/* Labels */}
      {/* Top: Delegación */}
      <text x={cx} y={cy - radius - 14} fill="#e5e7eb" fontSize={11} fontFamily="DM Sans" fontWeight={600} textAnchor="middle">
        Delegación
      </text>
      {/* Bottom: Discernimiento */}
      <text x={cx} y={cy + radius + 22} fill="#e5e7eb" fontSize={11} fontFamily="DM Sans" fontWeight={600} textAnchor="middle">
        Discernimiento
      </text>
      {/* Right: Descrip- / ción */}
      <text x={cx + radius + 10} y={cy - 4} fill="#e5e7eb" fontSize={11} fontFamily="DM Sans" fontWeight={600} textAnchor="start">
        Descrip-
      </text>
      <text x={cx + radius + 10} y={cy + 10} fill="#e5e7eb" fontSize={11} fontFamily="DM Sans" fontWeight={600} textAnchor="start">
        ción
      </text>
      {/* Left: Dili- / gencia */}
      <text x={cx - radius - 10} y={cy - 4} fill="#e5e7eb" fontSize={11} fontFamily="DM Sans" fontWeight={600} textAnchor="end">
        Dili-
      </text>
      <text x={cx - radius - 10} y={cy + 10} fill="#e5e7eb" fontSize={11} fontFamily="DM Sans" fontWeight={600} textAnchor="end">
        gencia
      </text>
    </svg>
  );
}

function FortalezaBar({ name, pct }: { name: string; pct: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#e5e7eb', fontWeight: 600 }}>
        <span>{name}</span>
        <span style={{ color: '#a855f7' }}>{pct}%</span>
      </div>
      <div style={{ height: 6, backgroundColor: '#1a1a2e', borderRadius: 999, overflow: 'hidden' }}>
        <div
          style={{
            width: `${Math.max(0, Math.min(100, pct))}%`,
            height: '100%',
            background: 'linear-gradient(90deg, #7c3aed, #a855f7)',
            borderRadius: 999,
          }}
        />
      </div>
    </div>
  );
}

export function BadgeCard({ nivel, score, fortaleza1, fortaleza2, pct1, pct2, scores }: BadgeCardProps) {
  const nivelColor = NIVEL_COLORS[nivel] ?? '#7c3aed';
  const nivelDesc = NIVEL_DESC[nivel] ?? '';

  // Auto-compute top 2 strongest dimensions if not provided
  const sorted = (Object.entries(scores) as Array<[keyof typeof scores, number]>).sort(
    (a, b) => b[1] - a[1],
  );
  const f1Name = fortaleza1 ?? DIM_NAMES[sorted[0][0]];
  const f1Pct = pct1 ?? sorted[0][1];
  const f2Name = fortaleza2 ?? DIM_NAMES[sorted[1][0]];
  const f2Pct = pct2 ?? sorted[1][1];

  return (
    <div
      id="badge-card"
      style={{
        width: 600,
        height: 520,
        backgroundColor: '#09090f',
        borderRadius: 20,
        position: 'relative',
        fontFamily: 'DM Sans, sans-serif',
        color: '#fff',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top gradient bar */}
      <div
        style={{
          height: 4,
          background: 'linear-gradient(90deg, #4f46e5, #7c3aed, #a855f7, #7c3aed, #4f46e5)',
        }}
      />

      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '18px 28px 0 28px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14 }}>
          <div
            style={{
              width: 18,
              height: 18,
              backgroundColor: '#7c3aed',
              borderRadius: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontSize: 14,
              fontWeight: 800,
              lineHeight: 1,
            }}
          >
            *
          </div>
          <span>BeTek Radar IA</span>
        </div>
        <div style={{ fontSize: 12, color: '#4b5563' }}>radar.betek.la</div>
      </div>

      {/* Subtitle */}
      <div style={{ padding: '14px 28px 0 28px' }}>
        <div style={{ color: '#a855f7', fontSize: 10, fontWeight: 700, letterSpacing: 1.2, textTransform: 'uppercase' }}>
          Mis competencias en IA
        </div>
        <div style={{ color: '#fff', fontSize: 15, fontWeight: 600, marginTop: 4 }}>
          Estas son mis 4 competencias de AI Fluency
        </div>
        <div style={{ color: '#6b7280', fontSize: 12, marginTop: 2 }}>
          medidas con el diagnóstico de BeTek Radar IA
        </div>
      </div>

      {/* Two-column body */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          padding: '18px 28px',
          gap: 24,
          alignItems: 'center',
        }}
      >
        {/* Left column */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
            <span style={{ fontSize: 52, fontWeight: 800, lineHeight: 1, color: '#fff' }}>{score}</span>
            <span style={{ fontSize: 20, color: '#a855f7', fontWeight: 600 }}>/100</span>
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '6px 14px',
              borderRadius: 999,
              backgroundColor: `${nivelColor}22`,
              border: `1px solid ${nivelColor}55`,
              color: nivelColor,
              fontWeight: 700,
              fontSize: 12,
              alignSelf: 'flex-start',
            }}
          >
            {nivel}
          </div>

          <div style={{ color: '#9ca3af', fontSize: 12, lineHeight: 1.4 }}>{nivelDesc}</div>

          <div style={{ marginTop: 4 }}>
            <div
              style={{
                color: '#a855f7',
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: 1.2,
                textTransform: 'uppercase',
                marginBottom: 8,
              }}
            >
              Mis fortalezas:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <FortalezaBar name={f1Name} pct={f1Pct} />
              <FortalezaBar name={f2Name} pct={f2Pct} />
            </div>
          </div>
        </div>

        {/* Right column: radar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Radar scores={scores} />
        </div>
      </div>

      {/* Footer */}
      <div
        style={{
          backgroundColor: '#0d0d1a',
          padding: '14px 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ fontSize: 12, color: '#9ca3af' }}>¿Cuál es tu nivel? Diagnóstico gratuito</div>
        <div
          style={{
            backgroundColor: '#7c3aed',
            color: '#fff',
            padding: '8px 16px',
            borderRadius: 8,
            fontWeight: 700,
            fontSize: 12,
          }}
        >
          radar.betek.la
        </div>
      </div>
    </div>
  );
}

export default BadgeCard;
