import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useEmailDomainMatch } from '@/hooks/useEmailDomainMatch';
import { Link } from 'react-router-dom';

interface EmailDomainMatchBannerProps {
  email: string;
  diagId: string | null;
  onLinked?: (empresaId: string, empresaNombre: string) => void;
  isLoggedIn?: boolean;
}

function pluralPersonas(n: number): string {
  return n === 1 ? '1 persona' : `${n} personas`;
}

export function EmailDomainMatchBanner({ email, diagId, onLinked, isLoggedIn = false }: EmailDomainMatchBannerProps) {
  const { status, empresa, dominio, check, linkDiagnostico, autoRegisterAndLink } = useEmailDomainMatch();
  const [linking, setLinking] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (email.includes('@') && email.includes('.')) {
      check(email);
      setDismissed(false);
    }
  }, [email, check]);

  if (dismissed || status === 'idle' || status === 'checking' || status === 'personal' || status === 'error') {
    return null;
  }

  if (status === 'linked' && empresa) {
    const n = empresa.diagnosticosCompletados;
    const numero = n === 0 ? 1 : n;
    return (
      <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-3">
        <div className="flex gap-3 items-start">
          <div className="text-2xl shrink-0" aria-hidden="true">✅</div>
          <p className="text-sm text-foreground">
            Eres la persona <strong>#{numero}</strong> de <strong>{empresa.nombre}</strong> — tu resultado está junto con el de tu equipo, todo anonimizado.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to={`/equipo/${empresa.id}`}>Ver comparación con mi equipo →</Link>
        </Button>
      </div>
    );
  }

  if (status === 'found' && empresa) {
    const n = empresa.diagnosticosCompletados;

    const handleLink = async () => {
      if (!diagId) return;
      setLinking(true);
      const ok = await linkDiagnostico(diagId, empresa.id);
      setLinking(false);
      if (ok) onLinked?.(empresa.id, empresa.nombre);
    };

    const titulo = n > 0
      ? `${pluralPersonas(n)} de ${empresa.nombre} ya lo hicieron`
      : `${empresa.nombre} ya está en BeTek Radar IA`;

    const cuerpo = n > 0
      ? `¿Te comparas de forma anónima? Nadie ve tu nombre ni tu score — solo el promedio del equipo.`
      : `Sé el primero de tu equipo en vincularte. Cuando más colegas lo hagan, podrán compararse de forma anónima.`;

    const ctaLabel = linking
      ? 'Vinculando...'
      : n > 0
        ? 'Ver cómo me comparo — anónimo'
        : `Vincularme a ${empresa.nombre}`;

    return (
      <div className="relative rounded-lg border border-primary/30 bg-primary/5 p-5">
        <button
          onClick={() => setDismissed(true)}
          className="absolute top-2 right-3 text-muted-foreground hover:text-foreground text-xs"
          aria-label="Cerrar"
        >
          ✕
        </button>
        <div className="flex gap-4">
          <div className="text-3xl shrink-0" aria-hidden="true">{n > 0 ? '👥' : '🏢'}</div>
          <div className="flex-1 space-y-3">
            <h4 className="font-heading text-base font-bold text-foreground">{titulo}</h4>
            <p className="text-sm text-muted-foreground">{cuerpo}</p>

            <div className="flex flex-wrap gap-2 pt-1">
              <Button onClick={handleLink} size="sm" disabled={!diagId || linking}>
                {ctaLabel}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setDismissed(true)}>
                No por ahora
              </Button>
            </div>

            {!diagId && !isLoggedIn && (
              <p className="text-xs text-muted-foreground">
                Primero guarda tu resultado con el correo de arriba.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (status === 'not_found' && dominio) {
    const base = dominio.split('.')[0] ?? '';
    const nombreSugerido = base
      .split('-')
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');

    const handleAutoLink = async () => {
      if (!diagId) return;
      setLinking(true);
      const ok = await autoRegisterAndLink(diagId, dominio);
      setLinking(false);
      if (ok && empresa) onLinked?.(empresa.id, empresa.nombre);
    };

    return (
      <div className="relative rounded-lg border border-border bg-muted/30 p-5">
        <button
          onClick={() => setDismissed(true)}
          className="absolute top-2 right-3 text-muted-foreground hover:text-foreground text-xs"
          aria-label="Cerrar"
        >
          ✕
        </button>
        <div className="flex gap-4">
          <div className="text-3xl shrink-0" aria-hidden="true">🏢</div>
          <div className="flex-1 space-y-3">
            <h4 className="font-heading text-base font-bold text-foreground">
              Sé de los primeros de {nombreSugerido} en hacer esto
            </h4>
            <p className="text-sm text-muted-foreground">
              Vincula tu resultado para que tus colegas puedan compararse contigo de forma anónima cuando lo hagan.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button onClick={handleAutoLink} size="sm" disabled={!diagId || linking}>
                {linking ? 'Creando…' : `Vincularme a ${nombreSugerido}`}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setDismissed(true)}>
                No por ahora
              </Button>
            </div>
            {!diagId && !isLoggedIn && (
              <p className="text-xs text-muted-foreground">
                Primero guarda tu resultado con el correo de arriba.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
