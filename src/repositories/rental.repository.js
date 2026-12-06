import { prisma } from '../config/prisma.js';

const include = {
  car: {
    select: {
      id: true, brand: true, model: true, plate: true, category: true,
      pricePerDay: true, status: true, managerId: true,
    },
  },
  customer: {
    select: { id: true, firstName: true, lastName: true, user: { select: { email: true } } },
  },
};

export const findFirst = (where, db = prisma) => db.rental.findFirst({ where, include });
export const findById = (id, db = prisma) => db.rental.findUnique({ where: { id }, include });

export const findPage = ({ where, skip, take }) =>
  Promise.all([
    prisma.rental.findMany({
      where, skip, take, include,
      orderBy: [{ startDate: 'desc' }, { id: 'desc' }],
    }),
    prisma.rental.count({ where }),
  ]);

// Dernières réservations créées
export const findRecent = (where, limit) =>
  prisma.rental.findMany({
    where,
    include,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: limit,
  });

// Une réservation active de la même voiture chevauche-t-elle cette période ?
// Bornes strictes (intervalles semi-ouverts) : une location peut commencer le jour où une autre finit.
// excludeId : ignorer la réservation elle-même (lors de la confirmation)
export const findOverlapping = (carId, startDate, endDate, db = prisma, excludeId) =>
  db.rental.findFirst({
    where: {
      carId,
      ...(excludeId && { id: { not: excludeId } }),
      status: { in: ['PENDING', 'CONFIRMED'] },
      startDate: { lt: endDate },
      endDate: { gt: startDate },
    },
  });

export const create = (data, db = prisma) => db.rental.create({ data, include });

export const updateStatus = (id, status, db = prisma) =>
  db.rental.update({ where: { id }, data: { status }, include });

export const countActiveByCar = (carId) =>
  prisma.rental.count({ where: { carId, status: { in: ['PENDING', 'CONFIRMED'] } } });
export const countByCar = (carId) => prisma.rental.count({ where: { carId } });
export const countActiveByCustomer = (customerId) =>
  prisma.rental.count({ where: { customerId, status: { in: ['PENDING', 'CONFIRMED'] } } });
export const countByCustomer = (customerId) => prisma.rental.count({ where: { customerId } });

// READ COMMITTED : après avoir obtenu le verrou, on lit toujours les données les plus récentes
export const transaction = (fn) => prisma.$transaction(fn, { isolationLevel: 'ReadCommitted' });