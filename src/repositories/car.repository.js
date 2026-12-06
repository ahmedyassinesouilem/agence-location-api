import { prisma } from '../config/prisma.js';

const manager = { select: { id: true, name: true, email: true } };

// Retourne [voitures de la page, nombre total] : les deux requêtes partent en parallèle
export const findPage = ({ where, orderBy, skip, take, withManager }) =>
  Promise.all([
    prisma.car.findMany({
      where,
      orderBy,
      skip,
      take,
      include: withManager ? { manager } : undefined,
    }),
    prisma.car.count({ where }),
  ]);

export const findDetail = (id, withManager) =>
  prisma.car.findUnique({ where: { id }, include: withManager ? { manager } : undefined });

export const findById = (id, db = prisma) => db.car.findUnique({ where: { id } });
export const create = (data, db = prisma) => db.car.create({ data });
export const update = (id, data, db = prisma) => db.car.update({ where: { id }, data });
export const remove = (id) => prisma.car.delete({ where: { id } });

export const countByManager = (managerId, excludeCarId, db = prisma) =>
  db.car.count({
    where: { managerId, ...(excludeCarId && { id: { not: excludeCarId } }) },
  });

export const transaction = (fn) => prisma.$transaction(fn);
export const lockById = (id, db = prisma) =>
  db.$queryRaw`SELECT id FROM Car WHERE id = ${id} FOR UPDATE`;