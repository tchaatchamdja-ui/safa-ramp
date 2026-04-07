import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../index.js'; // Ensure app is exported from index.js

describe('API Routing & Security', () => {

  it('devrait retourner le frontend ou une 404 sur racine /', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBeGreaterThanOrEqual(200);
    expect(res.status).toBeLessThan(500);
  });

  it('devrait retourner 401 pour un accès non autorisé à /api/users', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(401);
  });

});
