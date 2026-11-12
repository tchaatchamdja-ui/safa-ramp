// Client HTTP vers l'API RAMP (même origine ; proxy Vite en développement)
import { db } from './db.js';

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const tk = token ?? (await db.get('token'));
  if (tk) headers.Authorization = `Bearer ${tk}`;
  let res;
  try {
    res = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError('Serveur injoignable (hors-ligne ?)', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || `Erreur ${res.status}`, res.status);
  return data;
}

export const api = {
  login: (username, password) => request('/api/auth/login', { method: 'POST', body: { username, password }, token: '' }),
  changePassword: (username, oldPassword, newPassword) =>
    request('/api/auth/change-password', { method: 'POST', body: { username, oldPassword, newPassword }, token: '' }),
  settings: () => request('/api/settings'),
  pushInspection: (payload) => request('/api/field/inspections', { method: 'POST', body: payload })
};
