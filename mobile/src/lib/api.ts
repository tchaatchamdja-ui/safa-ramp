// Client HTTP vers l'API RAMP (back-office)
import { tokenStore } from './auth';
import type { Utilisateur } from './inspection';

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

let baseUrl = '';
export const setBaseUrl = (url: string) => { baseUrl = normalizeUrl(url); };
export const normalizeUrl = (url: string) => url.trim().replace(/\/+$/, '');

async function request<T>(path: string, opts: { method?: string; body?: unknown; auth?: boolean; timeoutMs?: number } = {}): Promise<T> {
  if (!baseUrl) throw new ApiError('Adresse du serveur non configurée', 0);
  const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (opts.auth !== false) {
    const token = await tokenStore.get();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 30000);
  let res: Response;
  try {
    res = await fetch(baseUrl + path, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined, signal: controller.signal });
  } catch {
    throw new ApiError('Serveur injoignable (réseau indisponible ou adresse incorrecte)', 0);
  } finally {
    clearTimeout(timer);
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new ApiError(data.error || `Erreur ${res.status}`, res.status);
  return data as T;
}

export interface LoginResponse { token: string; user: Utilisateur & { mustChangePassword?: boolean } }
export interface Setting { type: string; label: string; isActive?: boolean }

export const api = {
  login: (username: string, password: string) => request<LoginResponse>('/api/auth/login', { method: 'POST', body: { username, password }, auth: false }),
  changePassword: (username: string, oldPassword: string, newPassword: string) =>
    request<LoginResponse>('/api/auth/change-password', { method: 'POST', body: { username, oldPassword, newPassword }, auth: false }),
  settings: () => request<Setting[]>('/api/settings'),
  pushInspection: (payload: unknown) => request<{ id: string; duplicate: boolean }>('/api/field/inspections', { method: 'POST', body: payload, timeoutMs: 120000 })
};
