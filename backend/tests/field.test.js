import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../index.js';
import { validateFieldInspection } from '../routes/field.js';

const base = {
  clientId: 'abc', date: '2026-11-12', pays: 'Sénégal', exploitant: 'Air Test', aeronef: 'B737-800', immatriculation: '6V-ABC',
  itemsDetail: ['A01', 'A12'],
  anomalies: [{ itemCode: 'A12', description: 'CDN expiré', categorie: '3', action: '3c' }]
};

describe('Application mobile terrain — /api/field', () => {
  it('refuse une synchronisation sans jeton', async () => {
    const res = await request(app).post('/api/field/inspections').send(base);
    expect(res.status).toBe(401);
  });

  it('accepte une inspection conforme au référentiel EASA', () => {
    expect(validateFieldInspection(base)).toEqual([]);
  });

  it('exige les champs d’identification', () => {
    const errs = validateFieldInspection({ ...base, exploitant: '', date: '12/11/2026' });
    expect(errs.join()).toMatch(/exploitant/);
    expect(errs.join()).toMatch(/Date invalide/);
  });

  it('contrôle la cohérence catégorie / classe d’action', () => {
    const mk = (categorie, action) => validateFieldInspection({ ...base, anomalies: [{ itemCode: 'A12', description: 'x', categorie, action }] });
    expect(mk('1', '1')).toEqual([]);
    expect(mk('2', '2')).toEqual([]);
    expect(mk('3', '3d')).toEqual([]);
    expect(mk('G', '')).toEqual([]);
    expect(mk('3', '1').length).toBe(1);
    expect(mk('1', '3a').length).toBe(1);
    expect(mk('4', '1').join()).toMatch(/catégorie invalide/);
  });

  it('rejette les photos dans un format non image', () => {
    const errs = validateFieldInspection({ ...base, anomalies: [{ ...base.anomalies[0], photos: ['data:text/html;base64,PGI+'] }] });
    expect(errs.join()).toMatch(/photo/);
  });
});
