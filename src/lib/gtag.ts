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
