// Modèle d'inspection terrain + règles métier EASA
import { ITEMS, actionsAutorisees } from '../data/easa.js';

export const uid = () =>
  (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

const pad = (n) => String(n).padStart(2, '0');
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const nowHM = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

// Statuts locaux : brouillon → cloturee (prête à synchroniser) → synchronisee
export function newInspection(user, defaults = {}) {
  return {
    id: uid(),
    statutLocal: 'brouillon',
    createdAt: new Date().toISOString(),
    date: today(),
    heureDebut: nowHM(),
    heureFin: '',
    pays: defaults.pays || user?.state || '',
    aeroport: defaults.aeroport || '',
    exploitant: '',
    etatExploitant: '',
    aeronef: '',
    immatriculation: '',
    vol: '',
    provenance: '',
    destination: '',
    inspecteurs: user?.fullName || user?.username || '',
    items: {}, // code → 'C' (conforme) | 'E' (écart) | 'NA' (non applicable) ; absent = non inspecté
    findings: [], // { id, itemCode, description, categorie, action, stdRef, photos[] }
    observations: '',
    nomCdb: '',
    signatureCdb: '',
    serverId: null,
    syncError: ''
  };
}

export function stats(insp) {
  const inspected = ITEMS.filter((i) => insp.items[i.code] === 'C' || insp.items[i.code] === 'E');
  const byCat = { '1': 0, '2': 0, '3': 0, G: 0 };
  insp.findings.forEach((f) => { byCat[f.categorie] = (byCat[f.categorie] || 0) + 1; });
  const order = ['1', '2', '3a', '3b', '3c', '3d'];
  const maxAction = insp.findings.reduce((m, f) => (order.indexOf(f.action) > order.indexOf(m) ? f.action : m), '');
  return { inspected: inspected.length, inspectedCodes: inspected.map((i) => i.code), byCat, maxAction, total: insp.findings.length };
}

export function identificationErrors(insp) {
  const e = [];
  if (!insp.date) e.push('Date');
  if (!insp.pays) e.push("État d'inspection");
  if (!insp.exploitant) e.push('Exploitant');
  if (!insp.aeronef) e.push("Type d'aéronef");
  if (!insp.immatriculation) e.push('Immatriculation');
  return e;
}

export function findingErrors(f) {
  const e = [];
  if (!f.description?.trim()) e.push('Description du constat');
  if (!['1', '2', '3', 'G'].includes(f.categorie)) e.push('Catégorie');
  if (f.categorie !== 'G' && !actionsAutorisees(f.categorie).includes(f.action)) e.push("Classe d'action cohérente avec la catégorie");
  return e;
}

export function closingErrors(insp) {
  const e = identificationErrors(insp).map((x) => `Identification : ${x}`);
  const s = stats(insp);
  if (s.inspected === 0) e.push('Aucun item inspecté');
  ITEMS.forEach((it) => {
    if (insp.items[it.code] === 'E' && !insp.findings.some((f) => f.itemCode === it.code)) e.push(`${it.code} marqué en écart sans constat`);
  });
  insp.findings.forEach((f) => { if (findingErrors(f).length) e.push(`Constat ${f.itemCode} incomplet`); });
  return e;
}

// Statut transmis au back-office : « Ouvert » tant qu'une action de l'exploitant est attendue (Cat 2/3)
export function statutServeur(insp) {
  return insp.findings.some((f) => f.categorie === '2' || f.categorie === '3') ? 'Ouvert' : 'Clôturé';
}

export function toPayload(insp) {
  const s = stats(insp);
  return {
    clientId: insp.id,
    date: insp.date,
    pays: insp.pays,
    aeroport: insp.aeroport,
    exploitant: insp.exploitant,
    etatExploitant: insp.etatExploitant,
    aeronef: insp.aeronef,
    immatriculation: insp.immatriculation,
    vol: insp.vol,
    provenance: insp.provenance,
    destination: insp.destination,
    heureDebut: insp.heureDebut,
    heureFin: insp.heureFin,
    inspecteurs: insp.inspecteurs,
    status: statutServeur(insp),
    itemsDetail: s.inspectedCodes,
    observations: insp.observations,
    nomCdb: insp.nomCdb,
    signatureCdb: insp.signatureCdb,
    anomalies: insp.findings.map((f) => ({
      itemCode: f.itemCode,
      stdRef: f.stdRef,
      description: f.description,
      categorie: f.categorie,
      action: f.categorie === 'G' ? '' : f.action,
      photos: f.photos || []
    }))
  };
}
