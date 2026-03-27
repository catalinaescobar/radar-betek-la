import { useEffect, useRef } from 'react';

interface ScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export function ScoreRing({ score, size = 180, strokeWidth = 10, label }: ScoreRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const circleRef = useRef<SVGCircleElement>(null);

  const getColor = () => {
    if (score < 33) return 'hsl(0, 100%, 66%)';
    if (score < 66) return 'hsl(41, 95%, 57%)';
    return 'hsl(160, 100%, 39%)';
  };

  useEffect(() => {
    const el = circleRef.current;
    if (el) {
      el.style.strokeDashoffset = String(circumference);
      requestAnimationFrame(() => {
        el.style.transition = 'stroke-dashoffset 1.5s ease-out';
        el.style.strokeDashoffset = String(offset);
      });
    }
  }, [circumference, offset]);

  return (
    <div className="flex flex-col items-center gap-2">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="hsl(217, 35%, 10%)"
          strokeWidth={strokeWidth}
        />
        <circle
          ref={circleRef}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={getColor()}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference}
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center" style={{ width: size, height: size }}>
        <span className="font-heading text-4xl font-extrabold text-foreground">{score}</span>
        <span className="text-xs text-muted-foreground">/100</span>
      </div>
      {label && <span className="text-sm font-medium text-muted-foreground">{label}</span>}
    </div>
  );
}
