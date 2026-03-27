interface InsightItemProps {
  type: 'brecha' | 'fortaleza' | 'oportunidad';
  text: string;
}

export function InsightItem({ type, text }: InsightItemProps) {
  const config = {
    brecha: { border: 'border-l-destructive', icon: '⚠️', label: 'Brecha crítica' },
    fortaleza: { border: 'border-l-success', icon: '✅', label: 'Fortaleza' },
    oportunidad: { border: 'border-l-warning', icon: '💡', label: 'Oportunidad' },
  };

  const { border, icon, label } = config[type];

  return (
    <div className={`border-l-2 ${border} pl-4 py-2`}>
      <div className="flex items-center gap-2 mb-1">
        <span className="text-sm">{icon}</span>
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</span>
      </div>
      <p className="text-sm text-foreground">{text}</p>
    </div>
  );
}
