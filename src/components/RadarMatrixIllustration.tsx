/**
 * Decorative static illustration for the home page.
 * Shows: Org radar (6 axes) + Team radar (4 axes) + 2x2 matrix.
 * Uses brand colors: violet (#6C46EB) for org, green (#10B981) for team,
 * and golden accent (#F9B32A) for the matrix dot.
 */
export function RadarMatrixIllustration() {
  // Polygon points for hexagonal radar (6 axes), centered at (110,110), r=78
  const hexAxes = Array.from({ length: 6 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / 6;
    return {
      x: 110 + Math.cos(angle) * 78,
      y: 110 + Math.sin(angle) * 78,
    };
  });
  const hexGrid = (scale: number) =>
    hexAxes
      .map((p) => `${110 + (p.x - 110) * scale},${110 + (p.y - 110) * scale}`)
      .join(' ');

  // Org sample shape (illustrative, not real data)
  const orgShape = [0.55, 0.7, 0.45, 0.6, 0.5, 0.4]
    .map((s, i) => {
      const angle = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      return `${110 + Math.cos(angle) * 78 * s},${110 + Math.sin(angle) * 78 * s}`;
    })
    .join(' ');

  // 4-axis radar (square/diamond), centered at (110,110), r=78
  const quadAxes = Array.from({ length: 4 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / 4;
    return {
      x: 110 + Math.cos(angle) * 78,
      y: 110 + Math.sin(angle) * 78,
    };
  });
  const quadGrid = (scale: number) =>
    quadAxes
      .map((p) => `${110 + (p.x - 110) * scale},${110 + (p.y - 110) * scale}`)
      .join(' ');

  const teamShape = [0.6, 0.45, 0.55, 0.5]
    .map((s, i) => {
      const angle = -Math.PI / 2 + (i * Math.PI * 2) / 4;
      return `${110 + Math.cos(angle) * 78 * s},${110 + Math.sin(angle) * 78 * s}`;
    })
    .join(' ');

  const orgColor = '#6C46EB';
  const teamColor = '#10B981';
  const accent = '#F9B32A';
  const gridStroke = 'rgba(160,176,200,0.18)';
  const labelFill = '#A0B0C8';
  const titleFill = '#E8EDF5';

  return (
    <div
      className="rounded-xl border border-border bg-background/60 p-5 md:p-8"
      role="img"
      aria-label="Ilustración: Radar Organizacional, Radar del Equipo y matriz 2x2 de preparación para la IA"
    >
      {/* Two radars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
        {/* Org radar */}
        <div className="flex flex-col items-center">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
            Radar Organizacional
          </p>
          <svg viewBox="-30 0 280 220" className="w-full max-w-[280px] h-auto overflow-visible">
            {/* Grid rings */}
            {[0.33, 0.66, 1].map((s, i) => (
              <polygon
                key={i}
                points={hexGrid(s)}
                fill="none"
                stroke={gridStroke}
                strokeWidth="1"
              />
            ))}
            {/* Axes */}
            {hexAxes.map((p, i) => (
              <line
                key={i}
                x1="110"
                y1="110"
                x2={p.x}
                y2={p.y}
                stroke={gridStroke}
                strokeWidth="1"
              />
            ))}
            {/* Filled shape */}
            <polygon
              points={orgShape}
              fill={orgColor}
              fillOpacity="0.25"
              stroke={orgColor}
              strokeWidth="1.8"
            />
            {/* Labels */}
            {[
              { text: 'Liderazgo', i: 0 },
              { text: 'Cultura', i: 1 },
              { text: 'Datos', i: 2 },
              { text: 'IA en Operación', i: 3 },
              { text: 'Talento', i: 4 },
              { text: 'Aprendizaje', i: 5 },
            ].map(({ text, i }) => {
              const angle = -Math.PI / 2 + (i * Math.PI * 2) / 6;
              const x = 110 + Math.cos(angle) * 96;
              const y = 110 + Math.sin(angle) * 96;
              return (
                <text
                  key={i}
                  x={x}
                  y={y}
                  fontSize="9"
                  fontFamily="DM Sans, sans-serif"
                  fontWeight="500"
                  fill={labelFill}
                  textAnchor="middle"
                  dominantBaseline="middle"
                >
                  {text}
                </text>
              );
            })}
          </svg>
        </div>

        {/* Team radar */}
        <div className="flex flex-col items-center">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
            Radar del Equipo (promedio)
          </p>
          <svg viewBox="-30 0 280 220" className="w-full max-w-[280px] h-auto overflow-visible">
            {[0.33, 0.66, 1].map((s, i) => (
              <polygon
                key={i}
                points={quadGrid(s)}
                fill="none"
                stroke={gridStroke}
                strokeWidth="1"
              />
            ))}
            {quadAxes.map((p, i) => (
              <line
                key={i}
                x1="110"
                y1="110"
                x2={p.x}
                y2={p.y}
                stroke={gridStroke}
                strokeWidth="1"
              />
            ))}
            <polygon
              points={teamShape}
              fill={teamColor}
              fillOpacity="0.22"
              stroke={teamColor}
              strokeWidth="1.8"
            />
            {[
              { text: 'Delegación', i: 0 },
              { text: 'Descripción', i: 1 },
              { text: 'Discernimiento', i: 2 },
              { text: 'Diligencia', i: 3 },
            ].map(({ text, i }) => {
              const angle = -Math.PI / 2 + (i * Math.PI * 2) / 4;
              const x = 110 + Math.cos(angle) * 96;
              const y = 110 + Math.sin(angle) * 96;
              return (
                <text
                  key={i}
                  x={x}
                  y={y}
                  fontSize="10"
                  fontFamily="DM Sans, sans-serif"
                  fontWeight="500"
                  fill={labelFill}
                  textAnchor="middle"
                  dominantBaseline="middle"
                >
                  {text}
                </text>
              );
            })}
          </svg>
        </div>
      </div>

      {/* 2x2 matrix */}
      <div className="flex flex-col items-center">
        <svg viewBox="0 0 360 280" className="w-full max-w-[440px] h-auto">
          {/* Matrix box */}
          <rect
            x="60"
            y="30"
            width="260"
            height="210"
            fill="rgba(11,18,32,0.6)"
            stroke={gridStroke}
            strokeWidth="1"
            rx="6"
          />
          {/* Quadrant dividers */}
          <line x1="190" y1="30" x2="190" y2="240" stroke={gridStroke} strokeWidth="1" />
          <line x1="60" y1="135" x2="320" y2="135" stroke={gridStroke} strokeWidth="1" />

          {/* X axis: Madurez organizacional (− left, + right) below the box */}
          <text x="68" y="258" fontSize="11" fontFamily="DM Sans, sans-serif" fontWeight="700" fill={labelFill} textAnchor="start">
            −
          </text>
          <text x="190" y="258" fontSize="10" fontFamily="DM Sans, sans-serif" fontWeight="600" fill={labelFill} textAnchor="middle">
            Madurez organizacional
          </text>
          <text x="312" y="258" fontSize="11" fontFamily="DM Sans, sans-serif" fontWeight="700" fill={labelFill} textAnchor="end">
            +
          </text>

          {/* Y axis: Habilidades del equipo (− bottom, + top) to the left of the box */}
          <text x="50" y="38" fontSize="11" fontFamily="DM Sans, sans-serif" fontWeight="700" fill={labelFill} textAnchor="middle">
            +
          </text>
          <text x="50" y="236" fontSize="11" fontFamily="DM Sans, sans-serif" fontWeight="700" fill={labelFill} textAnchor="middle">
            −
          </text>
          <text
            x="22"
            y="135"
            fontSize="10"
            fontFamily="DM Sans, sans-serif"
            fontWeight="600"
            fill={labelFill}
            textAnchor="middle"
            transform="rotate(-90 22 135)"
          >
            Habilidades del equipo
          </text>

          {/* Quadrant labels — aligned with new axis orientation */}
          {/* Top-left: − madurez, + habilidades → Talento atrapado */}
          <text x="125" y="78" fontSize="11" fontFamily="DM Sans, sans-serif" fontWeight="700" fill={titleFill} textAnchor="middle">
            Talento
          </text>
          <text x="125" y="92" fontSize="11" fontFamily="DM Sans, sans-serif" fontWeight="700" fill={titleFill} textAnchor="middle">
            atrapado
          </text>

          {/* Top-right: + madurez, + habilidades → Organización IA-lista */}
          <text x="255" y="78" fontSize="11" fontFamily="DM Sans, sans-serif" fontWeight="700" fill={titleFill} textAnchor="middle">
            Organización
          </text>
          <text x="255" y="92" fontSize="11" fontFamily="DM Sans, sans-serif" fontWeight="700" fill={titleFill} textAnchor="middle">
            IA-lista
          </text>

          {/* Bottom-left: − madurez, − habilidades → Punto de partida */}
          <text x="125" y="183" fontSize="11" fontFamily="DM Sans, sans-serif" fontWeight="700" fill={titleFill} textAnchor="middle">
            Punto de
          </text>
          <text x="125" y="197" fontSize="11" fontFamily="DM Sans, sans-serif" fontWeight="700" fill={titleFill} textAnchor="middle">
            partida
          </text>

          {/* Bottom-right: + madurez, − habilidades → Inversión sin retorno aún */}
          <text x="255" y="183" fontSize="11" fontFamily="DM Sans, sans-serif" fontWeight="700" fill={titleFill} textAnchor="middle">
            Inversión sin
          </text>
          <text x="255" y="197" fontSize="11" fontFamily="DM Sans, sans-serif" fontWeight="700" fill={titleFill} textAnchor="middle">
            retorno aún
          </text>

          {/* Company position dot — illustrative, in "Talento atrapado" (top-left) */}
          <circle cx="150" cy="115" r="8" fill={accent} fillOpacity="0.25" />
          <circle cx="150" cy="115" r="4.5" fill={accent} stroke="#04080F" strokeWidth="1.5" />
          <text x="150" y="55" fontSize="9" fontFamily="DM Sans, sans-serif" fontWeight="600" fill={accent} textAnchor="middle">
            tu empresa
          </text>
          <line x1="150" y1="58" x2="150" y2="108" stroke={accent} strokeWidth="0.8" strokeDasharray="2 2" opacity="0.6" />
        </svg>
      </div>
    </div>
  );
}
