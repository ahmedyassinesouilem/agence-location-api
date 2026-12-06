import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app, prisma, resetDb, createStaff, login, auth, refreshCookie, PASSWORD } from './helpers.js';

const register = (body) => request(app).post('/api/auth/register').send(body);

describe('Authentification', () => {
  beforeAll(async () => {
    await resetDb();
    await createStaff({ name: 'Admin', email: 'admin@test.tn', role: 'ADMIN' });
  });
  afterAll(() => prisma.$disconnect());

  it("l'API est disponible", async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it("1. inscription d'un client avec des données valides → 201", async () => {
    const res = await register({ firstName: 'Sara', lastName: 'Test', email: 'sara@test.tn', password: PASSWORD });
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('sara@test.tn');
    expect(res.body.user.customer).toMatchObject({ firstName: 'Sara', lastName: 'Test' });
    expect(res.body.user).not.toHaveProperty('password');
  });

  it('2. inscription avec role "ADMIN" dans le body → le rôle reste CLIENT', async () => {
    const res = await register({
      firstName: 'Mallory', lastName: 'Pirate', email: 'mallory@test.tn', password: PASSWORD, role: 'ADMIN',
    });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('CLIENT');
  });

  it('inscription avec un e-mail déjà utilisé → 409', async () => {
    const res = await register({ firstName: 'Sara', lastName: 'Bis', email: 'sara@test.tn', password: PASSWORD });
    expect(res.status).toBe(409);
  });

  it('3. connexion valide → 200 + cookie httpOnly + access token', async () => {
    const { res, token } = await login('admin@test.tn');
    expect(res.status).toBe(200);
    expect(typeof token).toBe('string');
    expect(res.body.user).not.toHaveProperty('password');
    const cookie = res.headers['set-cookie'].find((c) => c.startsWith('refreshToken='));
    expect(cookie).toMatch(/HttpOnly/i);
  });

  it('connexion avec un mauvais mot de passe → 401', async () => {
    const { res } = await login('admin@test.tn', 'mauvais-mot-de-passe');
    expect(res.status).toBe(401);
  });

  it("GET /me retourne l'utilisateur connecté", async () => {
    const { token } = await login('admin@test.tn');
    const res = await request(app).get('/api/auth/me').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.email).toBe('admin@test.tn');
    expect(res.body).not.toHaveProperty('password');
  });

  it("refresh : renouvelle le token, et l'ancien refresh token n'est plus valable (rotation)", async () => {
    const { cookie } = await login('admin@test.tn');

    const first = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(first.status).toBe(200);
    expect(typeof first.body.accessToken).toBe('string');
    expect(refreshCookie(first)).toBeDefined();
    expect(refreshCookie(first)).not.toBe(cookie);

    const reused = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(reused.status).toBe(401);
  });

  it('refresh sans cookie → 401', async () => {
    const res = await request(app).post('/api/auth/refresh');
    expect(res.status).toBe(401);
  });

  it('17. déconnexion de la session courante → 204 + cookie supprimé', async () => {
    const { cookie } = await login('admin@test.tn');
    const res = await request(app).post('/api/auth/logout').set('Cookie', cookie);
    expect(res.status).toBe(204);
    expect(res.headers['set-cookie'].find((c) => c.startsWith('refreshToken='))).toMatch(/^refreshToken=;/);

    const after = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(after.status).toBe(401);
  });

  it('logout-all : révoque toutes les sessions', async () => {
    const a = await login('admin@test.tn');
    const b = await login('admin@test.tn');

    const res = await request(app).post('/api/auth/logout-all').set(auth(a.token));
    expect(res.status).toBe(204);

    expect((await request(app).post('/api/auth/refresh').set('Cookie', a.cookie)).status).toBe(401);
    expect((await request(app).post('/api/auth/refresh').set('Cookie', b.cookie)).status).toBe(401);
  });
});