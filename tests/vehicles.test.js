import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app, prisma, resetDb, createStaff, createClientAccount, createCar, login, auth } from './helpers.js';

const validCar = (plate) => ({
  brand: 'Toyota', model: 'Yaris', plate, category: 'ECONOMY', year: 2022, pricePerDay: 70,
});

describe('Véhicules', () => {
  let admin, client, employee;

  beforeAll(async () => {
    await resetDb();
    await createStaff({ name: 'Admin', email: 'admin@test.tn', role: 'ADMIN' });
    employee = await createStaff({ name: 'Employé', email: 'emp@test.tn', role: 'EMPLOYEE', maxCars: 1 });
    await createClientAccount('client@test.tn');
    admin = (await login('admin@test.tn')).token;
    client = (await login('client@test.tn')).token;
  });
  afterAll(() => prisma.$disconnect());

  it('5. consultation des véhicules sans token → 401', async () => {
    const res = await request(app).get('/api/vehicles');
    expect(res.status).toBe(401);
  });

  it('6. consultation des véhicules avec un token CLIENT → 200', async () => {
    await createCar();
    const res = await request(app).get('/api/vehicles').set(auth(client));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.pagination).toMatchObject({ page: 1, limit: 10 });
  });

  it("7. création d'un véhicule avec un compte CLIENT → 403", async () => {
    const res = await request(app).post('/api/vehicles').set(auth(client)).send(validCar('CLIENT-1'));
    expect(res.status).toBe(403);
  });

  it("8. création d'un véhicule par ADMIN avec un prix invalide → 400", async () => {
    const res = await request(app)
      .post('/api/vehicles').set(auth(admin))
      .send({ ...validCar('PRIX-1'), pricePerDay: -5 });
    expect(res.status).toBe(400);
  });

  it('9. deux véhicules avec la même immatriculation → la seconde création est refusée (409)', async () => {
    const first = await request(app).post('/api/vehicles').set(auth(admin)).send(validCar('DOUBLON-1'));
    expect(first.status).toBe(201);
    const second = await request(app).post('/api/vehicles').set(auth(admin)).send(validCar('DOUBLON-1'));
    expect(second.status).toBe(409);
  });

  it('filtres, tri et pagination', async () => {
    await createCar({ brand: 'Alpha', category: 'ECONOMY', pricePerDay: 50 });
    await createCar({ brand: 'Alpha', category: 'SUV', pricePerDay: 150 });
    await createCar({ brand: 'Beta', category: 'LUXURY', pricePerDay: 300 });

    const byBrand = await request(app).get('/api/vehicles?brand=Alpha').set(auth(admin));
    expect(byBrand.body.pagination.total).toBe(2);

    const byCategory = await request(app).get('/api/vehicles?brand=Alpha&category=SUV').set(auth(admin));
    expect(byCategory.body.data).toHaveLength(1);

    const byPrice = await request(app).get('/api/vehicles?brand=Alpha&maxPrice=100').set(auth(admin));
    expect(byPrice.body.data).toHaveLength(1);
    expect(Number(byPrice.body.data[0].pricePerDay)).toBe(50);

    const sorted = await request(app).get('/api/vehicles?brand=Alpha&sortBy=pricePerDay&order=desc').set(auth(admin));
    expect(Number(sorted.body.data[0].pricePerDay)).toBe(150);

    const page2 = await request(app).get('/api/vehicles?brand=Alpha&limit=1&page=2').set(auth(admin));
    expect(page2.body.data).toHaveLength(1);
    expect(page2.body.pagination).toMatchObject({ page: 2, limit: 1, total: 2, totalPages: 2 });
  });

  it('paramètres de requête invalides → 400', async () => {
    const res = await request(app).get('/api/vehicles?category=BATEAU&limit=500').set(auth(admin));
    expect(res.status).toBe(400);
  });

  it('un client ne voit pas les véhicules en maintenance', async () => {
    await createCar({ brand: 'Gamma', status: 'MAINTENANCE' });
    const res = await request(app).get('/api/vehicles?brand=Gamma').set(auth(client));
    expect(res.body.data).toHaveLength(0);
  });

  it("quota : un employé ne peut pas gérer plus de voitures que son maxCars", async () => {
    const first = await request(app)
      .post('/api/vehicles').set(auth(admin)).send({ ...validCar('QUOTA-1'), managerId: employee.id });
    expect(first.status).toBe(201);
    const second = await request(app)
      .post('/api/vehicles').set(auth(admin)).send({ ...validCar('QUOTA-2'), managerId: employee.id });
    expect(second.status).toBe(400);
  });
});