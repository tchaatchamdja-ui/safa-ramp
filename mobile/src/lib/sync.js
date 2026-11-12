// Synchronisation des inspections clôturées vers le back-office
import { db } from './db.js';
import { api, ApiError } from './api.js';
import { toPayload } from './inspection.js';

export async function syncAll() {
  const pending = (await db.listInspections()).filter((i) => i.statutLocal === 'cloturee');
  let ok = 0; let failed = 0; let authError = false;
  for (const insp of pending) {
    try {
      const res = await api.pushInspection(toPayload(insp));
      await db.saveInspection({ ...insp, statutLocal: 'synchronisee', serverId: res.id, syncedAt: new Date().toISOString(), syncError: '' });
      ok++;
    } catch (e) {
      failed++;
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) authError = true;
      await db.saveInspection({ ...insp, syncError: e.message });
      if (e instanceof ApiError && e.status === 0) break; // hors-ligne : inutile d'insister
    }
  }
  return { ok, failed, pending: pending.length, authError };
}

export async function refreshReferentiel() {
  const settings = await api.settings();
  const pick = (type) => settings.filter((s) => s.type === type && s.isActive !== false).map((s) => s.label).sort((a, b) => a.localeCompare(b));
  const ref = { states: pick('states'), exploitants: pick('exploitants'), aeronefs: pick('aeronefs'), fetchedAt: new Date().toISOString() };
  await db.set('referentiel', ref);
  return ref;
}
