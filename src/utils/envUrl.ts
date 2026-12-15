const LOCAL_URL_REGEX = /^(https?|wss?):\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i;

export const resolveApiBaseUrl = (): string => {
  const raw = import.meta.env.VITE_API_URL?.trim();
  if (raw) {
    // Never ship hardcoded localhost dev URLs inside a production bundle
    if (import.meta.env.PROD && LOCAL_URL_REGEX.test(raw)) {
      return '/api';
    }
    return raw.replace(/\/+$/, '');
  }
  return import.meta.env.PROD ? '/api' : 'http://localhost:5000/api';
};

export const resolveSocketOrigin = (): string => {
  const explicit = (import.meta.env.VITE_WS_URL || import.meta.env.VITE_SOCKET_URL)?.trim();
  if (explicit) {
    if (import.meta.env.PROD && LOCAL_URL_REGEX.test(explicit)) {
      return typeof window !== 'undefined' ? window.location.origin : '';
    }
    // Strip trailing /api so Socket.IO connects to root namespace '/' rather than '/api'
    return explicit.replace(/\/api\/?$/, '').replace(/\/+$/, '');
  }

  const apiBase = resolveApiBaseUrl();
  if (apiBase.startsWith('/')) {
    return typeof window !== 'undefined' ? window.location.origin : '';
  }
  return (
    apiBase.replace(/\/api\/?$/, '').replace(/\/+$/, '') ||
    (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5000')
  );
};
