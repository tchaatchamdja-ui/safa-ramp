// Modèle d'inspection terrain + règles métier EASA (logique pure, testée)
import { ITEMS, actionsAutorisees, type Categorie, type ClasseAction } from '../data/easa';

export type EtatItem = 'C' | 'E' | 'NA';
export type StatutLocal = 'brouillon' | 'cloturee' | 'synchronisee';

export interface Constat {
  id: string;
  itemCode: string;
  description: string;
  categorie: Categorie | '';
  action: ClasseAction | '';
  stdRef: string;
  photos: string[]; // URIs de fichiers locaux (répertoire documents de l'app)
}

export interface Inspection {
  id: string;
  statutLocal: StatutLocal;
  createdAt: string;
  updatedAt?: string;
  closedAt?: string;
  syncedAt?: string;
  date: string;
  heureDebut: string;
  heureFin: string;
  pays: string;
  aeroport: string;
  exploitant: string;
  etatExploitant: string;
  aeronef: string;
  immatriculation: string;
  vol: string;
  provenance: string;
  destination: string;
  inspecteurs: string;
  items: Record<string, EtatItem>;
  findings: Constat[];
  observations: string;
  nomCdb: string;
  signatureCdb: string; // SVG (data URL) ou ''
  serverId: string | null;
  syncError: string;
  lastSection?: string;
}

export interface Utilisateur { id: number; username: string; fullName?: string; role?: string; state?: string | null }

const pad = (n: number) => String(n).padStart(2, '0');
export const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const nowHM = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const formatDate = (iso: string) => {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

export function newInspection(id: string, user: Utilisateur | null, defaults: Partial<Inspection> = {}): Inspection {
  return {
    id,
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
    items: {},
    findings: [],
    observations: '',
    nomCdb: '',
    signatureCdb: '',
    serverId: null,
    syncError: ''
  };
}

const ACTION_ORDER: (ClasseAction | '')[] = ['', '1', '2', '3a', '3b', '3c', '3d'];

export function stats(insp: Inspection) {
  const inspectedCodes = ITEMS.filter((i) => insp.items[i.code] === 'C' || insp.items[i.code] === 'E').map((i) => i.code);
  const byCat: Record<Categorie, number> = { '1': 0, '2': 0, '3': 0, G: 0 };
  insp.findings.forEach((f) => { if (f.categorie) byCat[f.categorie] += 1; });
  const maxAction = insp.findings.reduce<ClasseAction | ''>(
    (m, f) => (ACTION_ORDER.indexOf(f.action) > ACTION_ORDER.indexOf(m) ? f.action : m), '');
  return { inspected: inspectedCodes.length, inspectedCodes, byCat, maxAction, total: insp.findings.length };
}

export function identificationErrors(insp: Inspection): string[] {
  const e: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(insp.date)) e.push('Date (AAAA-MM-JJ)');
  if (!insp.pays.trim()) e.push("État d'inspection");
  if (!insp.exploitant.trim()) e.push('Exploitant');
  if (!insp.aeronef.trim()) e.push("Type d'aéronef");
  if (!insp.immatriculation.trim()) e.push('Immatriculation');
  return e;
}

export function findingErrors(f: Constat): string[] {
  const e: string[] = [];
  if (!f.description.trim()) e.push('Description du constat');
  if (!f.categorie) e.push('Catégorie');
  else if (f.categorie !== 'G' && !actionsAutorisees(f.categorie).includes(f.action as ClasseAction)) {
    e.push("Classe d'action cohérente avec la catégorie");
  }
  return e;
}

export function closingErrors(insp: Inspection): string[] {
  const e = identificationErrors(insp).map((x) => `Identification : ${x}`);
  if (stats(insp).inspected === 0) e.push('Aucun item inspecté');
  ITEMS.forEach((it) => {
    if (insp.items[it.code] === 'E' && !insp.findings.some((f) => f.itemCode === it.code)) e.push(`${it.code} marqué en écart sans constat`);
  });
  insp.findings.forEach((f) => { if (findingErrors(f).length) e.push(`Constat ${f.itemCode} incomplet`); });
  return e;
}

/** Statut transmis au back-office : « Ouvert » tant qu'une action de l'exploitant est attendue (Cat 2/3). */
export function statutServeur(insp: Inspection): 'Ouvert' | 'Clôturé' {
  return insp.findings.some((f) => f.categorie === '2' || f.categorie === '3') ? 'Ouvert' : 'Clôturé';
}

/** Passage d'un item à un état : renvoie la nouvelle inspection et les constats supprimés. */
export function setItemState(insp: Inspection, code: string, value: EtatItem) {
  const current = insp.items[code];
  const items = { ...insp.items };
  let findings = insp.findings;
  const removed = current === 'E' ? insp.findings.filter((f) => f.itemCode === code) : [];
  if (current === 'E') findings = insp.findings.filter((f) => f.itemCode !== code);
  if (current === value) delete items[code]; else items[code] = value;
  return { next: { ...insp, items, findings }, removed };
}

export function upsertFinding(insp: Inspection, f: Constat): Inspection {
  const exists = insp.findings.some((x) => x.id === f.id);
  return {
    ...insp,
    items: { ...insp.items, [f.itemCode]: 'E' },
    findings: exists ? insp.findings.map((x) => (x.id === f.id ? f : x)) : [...insp.findings, f]
  };
}

export function removeFinding(insp: Inspection, id: string): Inspection {
  const target = insp.findings.find((f) => f.id === id);
  const findings = insp.findings.filter((f) => f.id !== id);
  const items = { ...insp.items };
  if (target && !findings.some((f) => f.itemCode === target.itemCode)) delete items[target.itemCode];
  return { ...insp, findings, items };
}

export interface PayloadAnomalie { itemCode: string; stdRef: string; description: string; categorie: string; action: string; photos: string[] }

/** Construit le corps envoyé à POST /api/field/inspections ; `photoToDataUrl` lit chaque photo locale. */
export async function toPayload(insp: Inspection, photoToDataUrl: (uri: string) => Promise<string>) {
  const s = stats(insp);
  const anomalies: PayloadAnomalie[] = [];
  for (const f of insp.findings) {
    const photos: string[] = [];
    for (const uri of f.photos) photos.push(await photoToDataUrl(uri));
    anomalies.push({ itemCode: f.itemCode, stdRef: f.stdRef, description: f.description, categorie: f.categorie, action: f.categorie === 'G' ? '' : f.action, photos });
  }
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
    anomalies
  };
}
