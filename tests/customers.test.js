import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app, prisma, resetDb, createStaff, createClientAccount, login, auth } from './helpers.js';

describe('Clients', () => {
  let admin, tokenA, tokenB, customerA, customerB;

  beforeAll(async () => {
    await resetDb();
    await createStaff({ name: 'Admin', email: 'admin@test.tn', role: 'ADMIN' });
    customerA = (await createClientAccount('a@test.tn')).customer;
    customerB = (await createClientAccount('b@test.tn')).customer;
    admin = (await login('admin@test.tn')).token;
    tokenA = (await login('a@test.tn')).token;
    tokenB = (await login('b@test.tn')).token;
  });
  afterAll(() => prisma.$disconnect());

  it('un client consulte son propre profil → 200', async () => {
    const res = await request(app).get(`/api/customers/${customerA.id}`).set(auth(tokenA));
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(customerA.id);
  });

  it("16. consultation du profil d'un autre client par un CLIENT → 403", async () => {
    const res = await request(app).get(`/api/customers/${customerB.id}`).set(auth(tokenA));
    expect(res.status).toBe(403);
  });

  it('un client ne peut pas lister les clients → 403', async () => {
    const res = await request(app).get('/api/customers').set(auth(tokenA));
    expect(res.status).toBe(403);
  });

  it('un client modifie son téléphone → 200', async () => {
    const res = await request(app)
      .patch(`/api/customers/${customerA.id}`).set(auth(tokenA)).send({ phone: '+216 55 123 456' });
    expect(res.status).toBe(200);
    expect(res.body.phone).toBe('+216 55 123 456');
  });

  it('un client ne peut pas modifier son rôle → 400', async () => {
    const res = await request(app)
      .patch(`/api/customers/${customerA.id}`).set(auth(tokenA)).send({ role: 'ADMIN' });
    expect(res.status).toBe(400);
  });

  it("un client ne peut pas modifier le profil d'un autre → 403", async () => {
    const res = await request(app)
      .patch(`/api/customers/${customerB.id}`).set(auth(tokenA)).send({ phone: '+216 99 999 999' });
    expect(res.status).toBe(403);
  });

  it("l'admin liste et recherche les clients → 200", async () => {
    const res = await request(app).get('/api/customers?search=b@test').set(auth(admin));
    expect(res.status).toBe(200);
    expect(res.body.pagination.total).toBe(1);
  });
});