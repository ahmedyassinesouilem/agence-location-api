import { prisma } from '../config/prisma.js';

const ACTIVE = ['PENDING', 'CONFIRMED'];

export const generalCounts = (now) =>
  Promise.all([
    prisma.car.count(),
    // disponible = statut AVAILABLE et aucune location active à cet instant (requête relationnelle)
    prisma.car.count({
      where: {
        status: 'AVAILABLE',
        rentals: { none: { status: { in: ACTIVE }, startDate: { lte: now }, endDate: { gt: now } } },
      },
    }),
    prisma.customer.count(),
    prisma.rental.count(),
    prisma.rental.count({ where: { status: 'CONFIRMED', startDate: { lte: now }, endDate: { gt: now } } }),
  ]);

export const yearStats = (from, to) => {
  const inYear = { startDate: { gte: from, lt: to } };
  const notCancelled = { ...inYear, status: { not: 'CANCELLED' } };
  return Promise.all([
    prisma.rental.count({ where: inYear }),
    prisma.rental.aggregate({ where: { ...inYear, status: 'COMPLETED' }, _sum: { totalPrice: true } }),
    prisma.rental.findMany({ where: notCancelled, select: { startDate: true, endDate: true } }),
    prisma.rental.groupBy({
      by: ['carId'],
      where: notCancelled,
      _count: { _all: true },
      orderBy: { _count: { carId: 'desc' } },
      take: 1,
    }),
    prisma.rental.groupBy({ by: ['status'], where: inYear, _count: { _all: true } }),
  ]);
};