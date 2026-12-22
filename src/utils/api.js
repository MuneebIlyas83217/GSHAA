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

function sanitizeErrorMessage(rawMessage) {
  const msg = String(rawMessage || '').trim();
  if (!msg) return 'Server error: something went wrong. Please try again.';
  if (/mongodb|mongo|shard-|buffering timed out|Database connection failed|MongooseError/i.test(msg)) {
    return 'Database error: unable to connect to the database. Please try again shortly.';
  }
  if (/E11000 duplicate key/i.test(msg)) {
    return 'Database error: a record with these details already exists.';
  }
  if (/Cast to ObjectId failed/i.test(msg)) {
    return 'Database error: invalid record ID provided.';
  }
  if (/smtp|535\s*5\.7\.8|Invalid login|EAUTH|nodemailer/i.test(msg)) {
    return 'Email service error: unable to send email right now. Please try again shortly.';
  }
  if (/ETIMEDOUT|timed out|timeout/i.test(msg)) {
    return 'Server timeout: the operation took too long. Please try again.';
  }
  if (/ENOTFOUND|ECONNREFUSED|ECONNRESET|EAI_AGAIN|EHOSTUNREACH|getaddrinfo/i.test(msg)) {
    return 'Server network error: could not reach a required service. Please try again shortly.';
  }
  return msg;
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
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('Request timed out. Please check your internet connection and try again.');
    }
    throw new Error('Network error: please check your internet connection and try again.');
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const body = await res.text();
    if (res.ok && body.trimStart().startsWith('<')) {
      throw new Error(
        `API configuration error: "${API_BASE}" returned HTML instead of JSON. Ensure the backend is deployed.`
      );
    }
    if (!res.ok) {
      if (res.status === 504) {
        throw new Error('Server timeout error (504). Please try again in a moment.');
      }
      if (res.status === 502 || res.status === 503) {
        throw new Error(`Server unavailable (HTTP ${res.status}). Please try again in a moment.`);
      }
      throw new Error(`Request failed (HTTP ${res.status}). Please try again.`);
    }
    return body;
  }

  const data = await res.json();

  if (!res.ok) {
    const raw = typeof data === 'object' && data?.error ? data.error : `Request failed (HTTP ${res.status}).`;
    throw new Error(sanitizeErrorMessage(raw));
  }
  return data;
}
