import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { hashPassword } from '../src/utils/password.js';

export { app, prisma };

export const PASSWORD = 'Password123!';

// Vide les tables (dans l'ordre des dépendances). La table Agency n'est pas touchée.
export const resetDb = async () => {
  await prisma.rental.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.car.deleteMany();
  await prisma.user.deleteMany();
};

export const createStaff = async ({ name, email, role, maxCars = 0 }) =>
  prisma.user.create({
    data: { name, email, password: await hashPassword(PASSWORD), role, maxCars },
  });

// Compte client avec son profil Customer
export const createClientAccount = async (email, customer = {}) =>
  prisma.user.create({
    data: {
      name: 'Test Client',
      email,
      password: await hashPassword(PASSWORD),
      role: 'CLIENT',
      customer: { create: { firstName: 'Test', lastName: 'Client', ...customer } },
    },
    include: { customer: true },
  });

let plateCounter = 0;
export const createCar = (overrides = {}) =>
  prisma.car.create({
    data: {
      brand: 'Kia',
      model: 'Picanto',
      plate: `TEST-${++plateCounter}-${Date.now()}`,
      category: 'ECONOMY',
      year: 2023,
      pricePerDay: 60,
      ...overrides,
    },
  });

// Connexion : retourne le token, le cookie de refresh ("refreshToken=...") et la réponse
export const login = async (email, password = PASSWORD) => {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return { res, token: res.body.accessToken, cookie: refreshCookie(res) };
};

export const refreshCookie = (res) => {
  const raw = (res.headers['set-cookie'] ?? []).find((c) => c.startsWith('refreshToken='));
  return raw ? raw.split(';')[0] : undefined;
};

export const auth = (token) => ({ Authorization: `Bearer ${token}` });