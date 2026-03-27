import { Programa, formatCOP } from '@/data/programas';

interface ProgramCardProps {
  programa: Programa;
  onSelect?: () => void;
  selected?: boolean;
}

export function ProgramCard({ programa, onSelect, selected }: ProgramCardProps) {
  return (
    <div
      onClick={onSelect}
      className={`rounded-lg bg-card p-4 border transition-all cursor-pointer hover:border-primary/30 ${
        selected ? 'border-primary ring-1 ring-primary/30' : 'border-border'
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="text-2xl">{programa.icon}</span>
        <div className="flex-1 min-w-0">
          <span className="text-xs font-medium text-muted-foreground">{programa.categoria}</span>
          <h4 className="font-heading text-sm font-bold text-foreground mt-0.5 leading-tight">{programa.nombre}</h4>
          <div className="flex gap-1 mt-2 flex-wrap">
            {programa.dims.map(d => (
              <span key={d} className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-medium">
                {d}
              </span>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Desde {formatCOP(programa.precioGrupo.basico)} / grupo
          </p>
        </div>
      </div>
    </div>
  );
}
