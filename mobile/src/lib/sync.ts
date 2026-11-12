// Synchronisation des inspections clôturées vers le back-office
import { store } from './db';
import { api, ApiError } from './api';
import { toPayload } from './inspection';
import { photoToDataUrl } from './photos';

export interface Referentiel { states: string[]; exploitants: string[]; aeronefs: string[]; fetchedAt?: string }
export const EMPTY_REF: Referentiel = { states: [], exploitants: [], aeronefs: [] };

export async function syncAll() {
  const pending = (await store.listInspections()).filter((i) => i.statutLocal === 'cloturee');
  let ok = 0; let failed = 0; let authError = false;
  for (const insp of pending) {
    try {
      const res = await api.pushInspection(await toPayload(insp, photoToDataUrl));
      await store.saveInspection({ ...insp, statutLocal: 'synchronisee', serverId: res.id, syncedAt: new Date().toISOString(), syncError: '' });
      ok++;
    } catch (e) {
      failed++;
      const err = e as Error;
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) authError = true;
      await store.saveInspection({ ...insp, syncError: err.message });
      if (e instanceof ApiError && (e.status === 0 || authError)) break; // hors-ligne ou session expirée
    }
  }
  return { ok, failed, pending: pending.length, authError };
}

export async function refreshReferentiel(): Promise<Referentiel> {
  const settings = await api.settings();
  const pick = (type: string) => settings
    .filter((s) => s.type === type && s.isActive !== false)
    .map((s) => s.label)
    .sort((a, b) => a.localeCompare(b));
  const ref = { states: pick('states'), exploitants: pick('exploitants'), aeronefs: pick('aeronefs'), fetchedAt: new Date().toISOString() };
  await store.set('referentiel', ref);
  return ref;
}
