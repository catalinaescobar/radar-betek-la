import { getScoreLabel } from '@/data/diagnostico-preguntas';

interface DimensionCardProps {
  icon: string;
  nombre: string;
  score: number;
  accentColor?: string;
}

export function DimensionCard({ icon, nombre, score, accentColor }: DimensionCardProps) {
  const { label, color } = getScoreLabel(score);

  const colorMap: Record<string, string> = {
    success: 'bg-success',
    warning: 'bg-warning',
    destructive: 'bg-destructive',
    primary: 'bg-primary',
    secondary: 'bg-secondary',
    accent: 'bg-accent',
  };

  const borderColorMap: Record<string, string> = {
    success: 'border-t-success',
    warning: 'border-t-warning',
    destructive: 'border-t-destructive',
    primary: 'border-t-primary',
    secondary: 'border-t-secondary',
    accent: 'border-t-accent',
  };

  const textColorMap: Record<string, string> = {
    success: 'text-success',
    warning: 'text-warning',
    destructive: 'text-destructive',
  };

  return (
    <div className={`rounded-lg bg-card p-4 border-t-2 ${borderColorMap[accentColor || color] || 'border-t-primary'}`}>
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xl">{icon}</span>
        <h4 className="font-heading text-sm font-bold text-foreground">{nombre}</h4>
      </div>
      <div className="flex items-end justify-between mb-2">
        <span className="font-heading text-2xl font-bold text-foreground">{score}</span>
        <span className={`text-xs font-medium ${textColorMap[color] || 'text-primary'}`}>{label}</span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-1000 ${colorMap[color] || 'bg-primary'}`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}
