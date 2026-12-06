import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app, prisma, resetDb, createStaff, createClientAccount, createCar, login, auth } from './helpers.js';

describe('Réservations', () => {
  let admin, client, car, firstId;

  const book = (token, vehicleId, startDate, endDate) =>
    request(app).post('/api/reservations').set(auth(token)).send({ vehicleId, startDate, endDate });

  beforeAll(async () => {
    await resetDb();
    await createStaff({ name: 'Admin', email: 'admin@test.tn', role: 'ADMIN' });
    await createClientAccount('client@test.tn');
    car = await createCar({ pricePerDay: 60 });
    admin = (await login('admin@test.tn')).token;
    client = (await login('client@test.tn')).token;
  });
  afterAll(() => prisma.$disconnect());

  it("10. réservation d'un véhicule inexistant → 404", async () => {
    const res = await book(client, 999999, '2030-01-10', '2030-01-15');
    expect(res.status).toBe(404);
  });

  it('11. date de fin antérieure à la date de début → 400', async () => {
    const res = await book(client, car.id, '2030-01-15', '2030-01-10');
    expect(res.status).toBe(400);
  });

  it('13. réservation valide → 201, statut PENDING, prix calculé (5 jours × 60)', async () => {
    const res = await book(client, car.id, '2030-01-10', '2030-01-15');
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('PENDING');
    expect(Number(res.body.totalPrice)).toBe(300);
    firstId = res.body.id;
  });

  it('12. période déjà réservée → 409', async () => {
    expect((await book(client, car.id, '2030-01-12', '2030-01-14')).status).toBe(409); // incluse
    expect((await book(client, car.id, '2030-01-14', '2030-01-18')).status).toBe(409); // débute pendant
    expect((await book(client, car.id, '2030-01-08', '2030-01-11')).status).toBe(409); // finit pendant
  });

  it("intervalles semi-ouverts : du 15 au 18 est accepté (le 15 est le jour de fin de la précédente)", async () => {
    const res = await book(client, car.id, '2030-01-15', '2030-01-18');
    expect(res.status).toBe(201);
  });

  it('un client ne peut pas confirmer une réservation → 403', async () => {
    const res = await request(app).patch(`/api/reservations/${firstId}/confirm`).set(auth(client));
    expect(res.status).toBe(403);
  });

  it('14. annulation autorisée → 200, statut CANCELLED', async () => {
    const res = await request(app).patch(`/api/reservations/${firstId}/cancel`).set(auth(client));
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('CANCELLED');
  });

  it('une réservation annulée ne peut plus être annulée ni confirmée → 409', async () => {
    expect((await request(app).patch(`/api/reservations/${firstId}/cancel`).set(auth(client))).status).toBe(409);
    expect((await request(app).patch(`/api/reservations/${firstId}/confirm`).set(auth(admin))).status).toBe(409);
  });

  it('15. réservation sur une période libérée après annulation → autorisée', async () => {
    const res = await book(client, car.id, '2030-01-10', '2030-01-15');
    expect(res.status).toBe(201);
  });

  it('cycle de vie : PENDING → CONFIRMED → COMPLETED (transitions interdites → 409)', async () => {
    const created = await book(client, car.id, '2030-02-01', '2030-02-03');
    const id = created.body.id;
    const patch = (action) => request(app).patch(`/api/reservations/${id}/${action}`).set(auth(admin));

    expect((await patch('complete')).status).toBe(409); // pas encore confirmée
    const confirmed = await patch('confirm');
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.status).toBe('CONFIRMED');
    const completed = await patch('complete');
    expect(completed.status).toBe(200);
    expect(completed.body.status).toBe('COMPLETED');
  });

  it('18. réservations récentes avec limit=5 : 5 résultats maximum, triés par date décroissante', async () => {
    for (let day = 1; day <= 6; day++) {
      const res = await book(client, car.id, `2030-03-0${day}`, `2030-03-0${day + 1}`);
      expect(res.status).toBe(201);
    }
    const res = await request(app).get('/api/reservations/recent?limit=5').set(auth(admin));
    expect(res.status).toBe(200);
    expect(res.body.length).toBeLessThanOrEqual(5);
    expect(res.body).toHaveLength(5);
    const times = res.body.map((r) => new Date(r.createdAt).getTime());
    expect(times).toEqual([...times].sort((a, b) => b - a));
  });

  it("un client ne peut pas filtrer sur un autre client → 403", async () => {
    const res = await request(app).get('/api/reservations?customerId=999999').set(auth(client));
    expect(res.status).toBe(403);
  });

  it('concurrence : deux réservations simultanées du même véhicule → un seul succès', async () => {
    const other = await createCar();
    const results = await Promise.all([
      book(client, other.id, '2030-06-01', '2030-06-05'),
      book(client, other.id, '2030-06-01', '2030-06-05'),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  });
});