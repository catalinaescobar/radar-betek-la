import { useState } from 'react';
import { Button } from '@/components/ui/button';

interface PaseDeMandoBannerProps {
  /** Nombre de la empresa, para personalizar el email */
  empresaNombre: string;
  /** Cantidad de diagnósticos individuales completados */
  completedCount: number;
  /** URL del dashboard (por defecto usa window.location.origin + /dashboard) */
  dashboardUrl?: string;
  /** Clave única para recordar el dismissal en localStorage */
  storageKey?: string;
}

/**
 * PaseDeMandoBanner
 *
 * Aparece cuando hay suficientes diagnósticos completados (umbral recomendado: 3)
 * y le da al empleado que registró la empresa las herramientas para pasarle
 * el acceso al líder de RRHH o Transformación Digital correcto.
 *
 * Usos:
 *  - GestionarEquipo.tsx: cuando completedCount >= 3
 *  - Panel de Alineación Org-Equipo: cuando se desbloquea
 *
 * El dismissal se persiste en localStorage para no molestar al usuario
 * en cada visita. La clave incluye empresaNombre para que sea por empresa.
 */
export function PaseDeMandoBanner({
  empresaNombre,
  completedCount,
  dashboardUrl,
  storageKey,
}: PaseDeMandoBannerProps) {
  const resolvedDashboardUrl = dashboardUrl ?? `${window.location.origin}/dashboard`;
  const resolvedStorageKey = storageKey ?? `pase-mando-dismissed-${empresaNombre}`;

  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(resolvedStorageKey) === 'true'
  );
  const [linkCopied, setLinkCopied] = useState(false);

  if (dismissed) return null;

  const handleDismiss = () => {
    localStorage.setItem(resolvedStorageKey, 'true');
    setDismissed(true);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(resolvedDashboardUrl);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2500);
  };

  // Email pre-redactado para reenviar al líder de talento
  const emailSubject = encodeURIComponent(
    `Resultados de AI Fluency en ${empresaNombre} — ${completedCount} personas evaluadas`
  );
  const emailBody = encodeURIComponent(
    `Hola,\n\n` +
    `Quería compartirte algo relevante para el equipo.\n\n` +
    `Completé el diagnóstico de AI Fluency en BeTek Radar IA, y ya somos ${completedCount} personas de ${empresaNombre} con resultados. ` +
    `El panel muestra las brechas de competencias con IA por área y la alineación entre la percepción directiva y las habilidades reales del equipo.\n\n` +
    `Como responsable de talento o transformación digital, creo que vale la pena revisarlo:\n` +
    `${resolvedDashboardUrl}\n\n` +
    `Es completamente gratuito. Si quieren profundizar con un análisis experto, BeTek ofrece una evaluación estratégica.\n\n` +
    `Saludos`
  );

  return (
    <div className="relative rounded-lg border border-primary/30 bg-primary/5 p-5">
      {/* Botón cerrar */}
      <button
        onClick={handleDismiss}
        aria-label="Cerrar"
        className="absolute top-3 right-3 text-muted-foreground hover:text-foreground text-sm"
      >
        ✕
      </button>

      <div className="flex gap-4">
        <div className="text-3xl shrink-0" aria-hidden="true">📬</div>
        <div className="flex-1 space-y-3">
          <h4 className="font-heading text-base font-bold text-foreground">
            Tu equipo tiene datos. ¿Los está viendo quien corresponde?
          </h4>
          <p className="text-sm text-muted-foreground">
            Con {completedCount} diagnósticos completados hay suficiente información
            para que el líder de RRHH o Transformación Digital tome decisiones reales.
            Compártele el acceso en un clic.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button asChild size="sm">
              <a href={`mailto:?subject=${emailSubject}&body=${emailBody}`}>
                ✉️ Enviar a mi líder de talento
              </a>
            </Button>
            <Button onClick={handleCopyLink} variant="outline" size="sm">
              {linkCopied ? '✅ Link copiado' : '📋 Copiar link del panel'}
            </Button>
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground mt-4 pl-12">
        ¿Ya eres tú el responsable de talento?{' '}
        <button onClick={handleDismiss} className="underline hover:text-foreground">
          Ocultar este mensaje
        </button>
      </p>
    </div>
  );
}
