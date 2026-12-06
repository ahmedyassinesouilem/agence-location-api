import { prisma } from '../config/prisma.js';

const include = { user: { select: { id: true, email: true } } };

export const findPage = ({ where, skip, take }) =>
  Promise.all([
    prisma.customer.findMany({ where, skip, take, include, orderBy: { id: 'asc' } }),
    prisma.customer.count({ where }),
  ]);

export const findFirst = (where) => prisma.customer.findFirst({ where, include });

// "data" peut contenir un bloc user: { update: {...} } : tout est modifié en une seule opération
export const update = (id, data) => prisma.customer.update({ where: { id }, data, include });