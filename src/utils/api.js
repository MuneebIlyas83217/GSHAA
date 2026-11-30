import { mockApiFetch } from './mockApi';

export function getToken() {
  return localStorage.getItem('gsha_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('gsha_token', token);
  else localStorage.removeItem('gsha_token');
}

export async function apiFetch(path, options = {}) {
  return mockApiFetch(path, options);
}
