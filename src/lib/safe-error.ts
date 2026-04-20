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
  const msg = (e.message || '').toLowerCase();

  // Auth / GoTrue errors (returned as plain messages)
  if (msg.includes('pwned') || msg.includes('compromised') || msg.includes('breach')) {
    return 'Esta contraseña aparece en filtraciones públicas. Elige una contraseña diferente y única.';
  }
  if (msg.includes('weak password') || msg.includes('password should be') || msg.includes('password is too')) {
    return 'La contraseña es muy débil. Usa al menos 8 caracteres con mayúsculas, números y un símbolo.';
  }
  if (msg.includes('user already registered') || msg.includes('already registered') || msg.includes('email address is already')) {
    return 'Ya existe una cuenta con ese correo. Intenta iniciar sesión.';
  }
  if (msg.includes('invalid email') || msg.includes('email address is invalid')) {
    return 'El correo electrónico no es válido.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Demasiados intentos. Espera unos minutos antes de volver a intentarlo.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Aún no confirmas tu correo. Revisa tu bandeja o reenvía el correo de confirmación.';
  }
  if (msg.includes('signup is disabled') || msg.includes('signups not allowed')) {
    return 'El registro está deshabilitado temporalmente.';
  }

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

  if (e.status === 422) {
    // Most 422s on /signup are validation errors (weak password, invalid email, HIBP)
    return 'Los datos no son válidos. Revisa la contraseña (evita contraseñas comunes o ya filtradas) y el correo.';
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
