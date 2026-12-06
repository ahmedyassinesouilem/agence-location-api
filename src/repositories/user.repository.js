import { prisma } from '../config/prisma.js'; // adaptez au chemin de votre client Prisma

const customerSelect = {
  select: { id: true, firstName: true, lastName: true, phone: true, driverLicense: true },
};

// Champs exposés par l'API : jamais le mot de passe
export const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  maxCars: true,
  createdAt: true,
  customer: customerSelect, // null pour ADMIN et EMPLOYEE
};

export const findById = (id) =>
  prisma.user.findUnique({ where: { id }, select: userSelect });

// Avec le mot de passe : réservé au login et au changement de mot de passe
export const findByEmail = (email) =>
  prisma.user.findUnique({ where: { email } });

export const findByIdWithPassword = (id) =>
  prisma.user.findUnique({ where: { id } });

export const create = (data) =>
  prisma.user.create({ data, select: userSelect });
// Inscription publique : le rôle est écrit ici, jamais pris dans la requête.
// User + Customer sont créés ensemble, en une seule opération.
export const createClient = ({ firstName, lastName, email, passwordHash, phone, driverLicense }) =>
  prisma.user.create({
    data: {
      name: `${firstName} ${lastName}`,
      email,
      password: passwordHash,
      role: 'CLIENT',
      customer: { create: { firstName, lastName, phone, driverLicense } },
    },
    select: userSelect,
  });

export const updatePassword = (id, password) =>
  prisma.user.update({ where: { id }, data: { password } });
// Utilisateur + nombre de voitures qu'il gère
const withCarCount = { ...userSelect, _count: { select: { managedCars: true } } };

export const findMany = (role) =>
  prisma.user.findMany({ where: { role }, select: withCarCount, orderBy: { id: 'asc' } });

export const findByIdWithCarCount = (id) =>
  prisma.user.findUnique({ where: { id }, select: withCarCount });

export const update = (id, data) =>
  prisma.user.update({ where: { id }, data, select: userSelect });

export const remove = (id) => prisma.user.delete({ where: { id } });
export const findEmployeeById = (id, db = prisma) =>
  db.user.findFirst({ where: { id, role: 'EMPLOYEE' } });

// Verrou de ligne : deux assignations simultanées pour le même employé passent l'une après l'autre
export const lockById = (id, db = prisma) =>
  db.$queryRaw`SELECT id FROM User WHERE id = ${id} FOR UPDATE`;