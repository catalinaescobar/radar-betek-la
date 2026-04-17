// Translates raw Supabase / Postgres errors into safe, user-friendly Spanish messages.
// Full error details should only be logged to the console (server-side monitoring), never shown in toasts.

const GENERIC_MESSAGE = 'Ocurrió un error inesperado. Por favor, inténtalo de nuevo.';

interface MaybePgError {
  code?: string;
  message?: string;
  status?: number;
}

export function safeErrorMessage(err: unknown, fallback: string = GENERIC_MESSAGE): string {
  if (!err) return fallback;
  const e = err as MaybePgError;

  // Map a small set of well-known Postgres / Supabase codes to safe messages.
  switch (e.code) {
    case '23505':
      return 'Ya existe un registro con esos datos.';
    case '23503':
      return 'No se pudo completar la operación por una referencia faltante.';
    case '23514':
      return 'Algunos datos no cumplen los requisitos. Revisa los campos.';
    case '23502':
      return 'Faltan datos obligatorios.';
    case '42501':
    case 'PGRST301':
      return 'No tienes permisos para realizar esta acción.';
    case 'PGRST116':
      return 'No se encontró el registro solicitado.';
  }

  if (e.status === 401 || e.status === 403) {
    return 'No tienes permisos para realizar esta acción.';
  }

  return fallback;
}

export function logError(context: string, err: unknown): void {
  // Keep full details in the console only.
  // eslint-disable-next-line no-console
  console.error(`[${context}]`, err);
}
