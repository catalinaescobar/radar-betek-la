// Google Analytics 4 helper. The gtag script is loaded in index.html.
declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackGA(event: string, params?: Record<string, unknown>) {
  try {
    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag('event', event, params || {});
    }
  } catch {
    // never break the app for analytics
  }
}

const START_KEY = 'radar_inicio';

export function markDiagnosticoStart() {
  try {
    localStorage.setItem(START_KEY, Date.now().toString());
  } catch {
    /* ignore */
  }
}

export function getStartTime(): number {
  try {
    return parseInt(localStorage.getItem(START_KEY) || '0', 10) || 0;
  } catch {
    return 0;
  }
}

export function getElapsedSeconds(): number | null {
  const t = getStartTime();
  if (!t) return null;
  return Math.round((Date.now() - t) / 1000);
}

export function clearDiagnosticoStart() {
  try {
    localStorage.removeItem(START_KEY);
  } catch {
    /* ignore */
  }
}
