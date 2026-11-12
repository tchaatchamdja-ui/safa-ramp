/**
 * Test d'intégration avec un serveur RAMP réel (ignoré si RAMP_API_URL n'est pas défini) :
 *   RAMP_API_URL=http://localhost:5070 RAMP_USER=admin RAMP_PASSWORD=admin npx jest integration
 */
import { api, setBaseUrl } from '../lib/api';
import { newInspection, setItemState, toPayload, upsertFinding } from '../lib/inspection';
import { signatureDataUrl } from '../lib/signature';

let mockToken: string | null = null;
jest.mock('../lib/auth', () => ({ tokenStore: { get: async () => mockToken, set: async () => {}, clear: async () => {} } }));

// L'environnement jest-expo remplace fetch par un bouchon : on utilise ici une implémentation HTTP réelle (Node)
function nodeFetch(url: string, init: { method?: string; headers?: Record<string, string>; body?: string } = {}) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const http = require('http') as typeof import('http');
  return new Promise((resolve, reject) => {
    const req = http.request(url, { method: init.method || 'GET', headers: init.headers }, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => resolve({ ok: (res.statusCode || 0) < 400, status: res.statusCode, json: async () => JSON.parse(data) }));
    });
    req.on('error', reject);
    if (init.body) req.write(init.body);
    req.end();
  });
}

const URL_ = process.env.RAMP_API_URL;
if (URL_) (globalThis as unknown as { fetch: unknown }).fetch = nodeFetch;
const maybe = URL_ ? describe : describe.skip;

maybe('Synchronisation avec le back-office RAMP', () => {
  it('se connecte, télécharge le référentiel et transmet une inspection (idempotent)', async () => {
    setBaseUrl(URL_!);
    const login = await api.login(process.env.RAMP_USER || 'admin', process.env.RAMP_PASSWORD || 'admin');
    mockToken = login.token;
    const settings = await api.settings();
    expect(settings.some((s) => s.type === 'exploitants')).toBe(true);

    let insp = { ...newInspection(`it-${Date.now()}`, login.user), pays: 'Sénégal', exploitant: 'Air Intégration', aeronef: 'A320', immatriculation: '6v-int', vol: 'it1' };
    insp = setItemState(insp, 'A01', 'C').next;
    insp = upsertFinding(insp, { id: 'f1', itemCode: 'B05', description: 'Gilet manquant rang 12', categorie: '2', action: '2', stdRef: 'OACI Annexe 6 Partie I', photos: ['p1'] });
    insp.signatureCdb = signatureDataUrl([[[1, 1], [40, 30], [80, 5]]], 300, 160);
    const jpeg = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
    const payload = await toPayload(insp, async () => `data:image/jpeg;base64,${jpeg}`);

    const r1 = await api.pushInspection(payload);
    expect(r1.duplicate).toBe(false);
    const r2 = await api.pushInspection(payload);
    expect(r2).toEqual({ id: r1.id, duplicate: true });
  });
});
