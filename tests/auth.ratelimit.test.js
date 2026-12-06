import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app, prisma, resetDb, createStaff } from './helpers.js';

describe('Rate limit sur /api/auth/login', () => {
  beforeAll(async () => {
    await resetDb();
    await createStaff({ name: 'Admin', email: 'admin@test.tn', role: 'ADMIN' });
  });
  afterAll(() => prisma.$disconnect());

  it('4. connexion répétée avec un mauvais mot de passe : la 6e tentative retourne 429', async () => {
    const statuses = [];
    for (let i = 0; i < 6; i++) {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@test.tn', password: 'mauvais-mot-de-passe' });
      statuses.push(res.status);
    }
    expect(statuses.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
    expect(statuses[5]).toBe(429);
  });
});