import { ITEMS, actionsAutorisees, actionParDefaut } from '../data/easa';
import {
  closingErrors, findingErrors, newInspection, removeFinding, setItemState, stats, statutServeur, toPayload, upsertFinding, type Constat
} from '../lib/inspection';
import { reportHtml } from '../lib/report';
import { signatureDataUrl, strokesToPath } from '../lib/signature';

const user = { id: 1, username: 'insp', fullName: 'Inspecteur Test', state: 'Sénégal' };
const base = () => ({ ...newInspection('id-1', user), exploitant: 'Air Test', aeronef: 'B737-800', immatriculation: '6V-ABC' });
const constat = (o: Partial<Constat> = {}): Constat => ({ id: 'f1', itemCode: 'A12', description: 'CDN expiré', categorie: '3', action: '3c', stdRef: 'Annexe 8', photos: [], ...o });

describe('Référentiel EASA', () => {
  it('contient 54 items aux codes uniques compatibles avec la base RAMP', () => {
    expect(ITEMS).toHaveLength(54);
    expect(new Set(ITEMS.map((i) => i.code)).size).toBe(54);
    ITEMS.forEach((i) => expect(i.code).toMatch(/^[A-E]\d{2}$/));
  });
  it('applique la règle catégorie → classe d’action', () => {
    expect(actionsAutorisees('1')).toEqual(['1']);
    expect(actionsAutorisees('2')).toEqual(['2']);
    expect(actionsAutorisees('3')).toEqual(['3a', '3b', '3c', '3d']);
    expect(actionsAutorisees('G')).toEqual([]);
    expect(actionParDefaut('3')).toBe('3b');
  });
});

describe('Inspection', () => {
  it('reprend l’État de l’inspecteur et son nom', () => {
    const i = newInspection('x', user);
    expect(i.pays).toBe('Sénégal');
    expect(i.inspecteurs).toBe('Inspecteur Test');
  });

  it('compte les items inspectés (N/A exclus) et la classe max', () => {
    let i = base();
    i = setItemState(i, 'A01', 'C').next;
    i = setItemState(i, 'C01', 'NA').next;
    i = upsertFinding(i, constat());
    i = upsertFinding(i, constat({ id: 'f2', itemCode: 'C04', categorie: '1', action: '1' }));
    const s = stats(i);
    expect(s.inspectedCodes).toEqual(['A01', 'A12', 'C04']);
    expect(s.byCat).toEqual({ '1': 1, '2': 0, '3': 1, G: 0 });
    expect(s.maxAction).toBe('3c');
    expect(statutServeur(i)).toBe('Ouvert');
  });

  it('supprime les constats quand un item en écart change d’état', () => {
    let i = upsertFinding(base(), constat());
    const r = setItemState(i, 'A12', 'C');
    expect(r.removed).toHaveLength(1);
    expect(r.next.findings).toHaveLength(0);
    expect(r.next.items.A12).toBe('C');
    i = setItemState(r.next, 'A12', 'C').next; // re-sélection = non inspecté
    expect(i.items.A12).toBeUndefined();
  });

  it('retire l’état « Écart » quand le dernier constat de l’item est supprimé', () => {
    const i = removeFinding(upsertFinding(base(), constat()), 'f1');
    expect(i.items.A12).toBeUndefined();
  });

  it('valide un constat', () => {
    expect(findingErrors(constat())).toEqual([]);
    expect(findingErrors(constat({ categorie: '3', action: '1' }))).toHaveLength(1);
    expect(findingErrors(constat({ categorie: 'G', action: '' }))).toEqual([]);
    expect(findingErrors(constat({ description: ' ', categorie: '' }))).toHaveLength(2);
  });

  it('bloque la clôture tant que l’inspection est incomplète', () => {
    const vide = { ...newInspection('x', user), exploitant: '' };
    expect(closingErrors(vide).join()).toMatch(/Exploitant/);
    expect(closingErrors(vide).join()).toMatch(/Aucun item/);
    const ok = setItemState(base(), 'A01', 'C').next;
    expect(closingErrors(ok)).toEqual([]);
    expect(statutServeur(ok)).toBe('Clôturé');
  });

  it('produit le corps attendu par POST /api/field/inspections', async () => {
    const i = upsertFinding(base(), constat({ photos: ['file:///p1.jpg'] }));
    const p = await toPayload(i, async (uri) => `data:image/jpeg;base64,${uri.length}`);
    expect(p.clientId).toBe('id-1');
    expect(p.status).toBe('Ouvert');
    expect(p.itemsDetail).toEqual(['A12']);
    expect(p.anomalies[0]).toEqual({ itemCode: 'A12', stdRef: 'Annexe 8', description: 'CDN expiré', categorie: '3', action: '3c', photos: ['data:image/jpeg;base64,14'] });
  });
});

describe('Compte-rendu et signature', () => {
  it('échappe le HTML saisi', () => {
    const i = upsertFinding(base(), constat({ description: '<script>x</script>' }));
    const html = reportHtml(i);
    expect(html).not.toContain('<script>x');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('Classe 3c');
  });
  it('convertit les tracés en SVG', () => {
    expect(strokesToPath([[[0, 0], [10, 5]]])).toBe('M0.0 0.0 L10.0 5.0');
    expect(signatureDataUrl([], 100, 50)).toBe('');
    const url = signatureDataUrl([[[0, 0], [10, 5]]], 100, 50);
    expect(url.startsWith('data:image/svg+xml;base64,')).toBe(true);
    expect(atob(url.split(',')[1])).toContain('<path d="M0.0 0.0 L10.0 5.0"');
  });
});
