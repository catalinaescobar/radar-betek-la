interface BadgeCardProps {
  nivel: string;
  score: number;
  fortaleza: string;
  scores: Record<string, number>;
}

const NIVEL_COLORS: Record<string, string> = {
  'Novato': '#ef4444',
  'Explorador': '#f59e0b',
  'Usuario efectivo': '#22c55e',
  'Líder IA': '#7C3AED',
};

const DIMS = ['DEL', 'DES', 'DIS', 'DIL'];

function Radar({ scores }: { scores: Record<string, number> }) {
  const size = 200;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 80;

  // 4 axes at top, right, bottom, left
  const angles = DIMS.map((_, i) => -Math.PI / 2 + (i * 2 * Math.PI) / 4);

  const point = (value: number, angle: number) => {
    const r = (value / 100) * radius;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  };

  const axisEnd = (angle: number) => [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];

  const polygon = DIMS.map((d, i) => {
    const [x, y] = point(scores[d] ?? 0, angles[i]);
    return `${x},${y}`;
  }).join(' ');

  const labelPos = (angle: number) => {
    const r = radius + 16;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  };

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* Grid rings */}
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
      {angles.map((a, i) => {
        const [x, y] = axisEnd(a);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#2a2a3e" strokeWidth={1} />;
      })}
      {/* Data */}
      <polygon points={polygon} fill="#7C3AED" fillOpacity={0.35} stroke="#7C3AED" strokeWidth={2} />
      {/* Labels */}
      {DIMS.map((d, i) => {
        const [x, y] = labelPos(angles[i]);
        return (
          <text
            key={d}
            x={x}
            y={y}
            fill="#A0B0C8"
            fontSize={11}
            fontFamily="DM Sans"
            fontWeight={700}
            textAnchor="middle"
            dominantBaseline="middle"
          >
            {d}
          </text>
        );
      })}
    </svg>
  );
}

export function BadgeCard({ nivel, score, fortaleza, scores }: BadgeCardProps) {
  const nivelColor = NIVEL_COLORS[nivel] ?? '#7C3AED';

  return (
    <div
      id="badge-card"
      style={{
        width: 480,
        height: 480,
        backgroundColor: '#0D0D1A',
        position: 'relative',
        fontFamily: 'DM Sans, sans-serif',
        color: '#fff',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top purple bar */}
      <div style={{ height: 3, backgroundColor: '#7C3AED', width: '100%' }} />

      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '20px 28px 0 28px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14 }}>
          <span style={{ color: '#7C3AED', fontSize: 18 }}>*</span>
          <span>BeTek Radar IA</span>
        </div>
        <div style={{ fontSize: 12, color: '#A0B0C8' }}>radar.betek.la</div>
      </div>

      {/* Middle */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          padding: '0 28px',
          gap: 20,
        }}
      >
        {/* Left side */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '6px 14px',
              borderRadius: 999,
              backgroundColor: `${nivelColor}22`,
              border: `1px solid ${nivelColor}`,
              color: nivelColor,
              fontWeight: 700,
              fontSize: 13,
              alignSelf: 'flex-start',
            }}
          >
            {nivel}
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
            <span style={{ fontSize: 72, fontWeight: 800, lineHeight: 1, color: '#fff' }}>
              {score}
            </span>
            <span style={{ fontSize: 24, color: '#6b7280', fontWeight: 500 }}>/100</span>
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '8px 14px',
              borderRadius: 8,
              backgroundColor: 'rgba(124, 70, 235, 0.18)',
              border: '1px solid rgba(124, 70, 235, 0.4)',
              color: '#C4B5FD',
              fontSize: 12,
              fontWeight: 500,
              alignSelf: 'flex-start',
              maxWidth: '100%',
            }}
          >
            <span style={{ marginRight: 6 }}>💪</span>
            {fortaleza}
          </div>
        </div>

        {/* Right side: radar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Radar scores={scores} />
        </div>
      </div>

      {/* Footer */}
      <div
        style={{
          padding: '16px 28px 24px 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: '1px solid #1a1a2e',
        }}
      >
        <div style={{ fontSize: 13, color: '#A0B0C8' }}>¿Cuál es tu nivel de AI Fluency?</div>
        <div
          style={{
            backgroundColor: '#7C3AED',
            color: '#fff',
            padding: '8px 16px',
            borderRadius: 8,
            fontWeight: 700,
            fontSize: 13,
          }}
        >
          radar.betek.la
        </div>
      </div>
    </div>
  );
}

export default BadgeCard;
