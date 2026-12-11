// In production the API is deployed alongside the frontend on Vercel, so the
// same-origin `/api` base works by default. Set VITE_API_URL only when the backend
// is hosted separately (for example `https://gsha-api.onrender.com/api`).
function normalizeBase(value) {
  const raw = (value || '').trim();
  if (!raw) return '/api';

  const withoutTrailingSlash = raw.replace(/\/+$/, '');
  if (withoutTrailingSlash.startsWith('/')) return withoutTrailingSlash;

  try {
    const url = new URL(withoutTrailingSlash);
    // A bare origin (e.g. https://gsha-server.vercel.app) means the API is hosted
    // elsewhere. Route through this deployment's own /api proxy (see vercel.json)
    // so requests stay same-origin and CORS cannot block them.
    if (url.pathname === '' || url.pathname === '/') return '/api';
    return withoutTrailingSlash;
  } catch {
    return withoutTrailingSlash;
  }
}

export const API_BASE = normalizeBase(import.meta.env.VITE_API_URL);

export function getToken() {
  return localStorage.getItem('gsha_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('gsha_token', token);
  else localStorage.removeItem('gsha_token');
}

export function apiUrl(path = '') {
  return `${API_BASE}${path}`;
}

export async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  let res;
  try {
    res = await fetch(apiUrl(path), {
      ...options,
      headers
    });
  } catch {
    // Network-level failure (server down, offline, DNS): fetch rejects with a
    // generic "Failed to fetch"; give the user something actionable instead.
    throw new Error('Could not reach the GSHA server. Check your connection and try again.');
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    // A common deployment mistake is the SPA fallback serving index.html for API
    // requests. Surface a clear error instead of returning HTML as if it were data.
    const body = await res.text();
    if (res.ok && body.trimStart().startsWith('<')) {
      throw new Error(
        `The API at "${API_BASE}" returned an HTML page instead of JSON. Make sure the backend is deployed and VITE_API_URL points to it.`
      );
    }
    if (!res.ok) {
      throw new Error(`Request failed (${res.status})`);
    }
    return body;
  }

  const data = await res.json();

  if (!res.ok) {
    const message = typeof data === 'object' && data?.error ? data.error : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data;
}
