import { prisma } from '../config/prisma.js';

export const create = (data, db = prisma) => db.refreshToken.create({ data });

export const findByHash = (tokenHash) => prisma.refreshToken.findUnique({ where: { tokenHash } });

// Révoque seulement si le token est encore actif. count === 0 : déjà révoqué
export const revokeIfActive = (id, db = prisma) =>
  db.refreshToken.updateMany({ where: { id, revokedAt: null }, data: { revokedAt: new Date() } });

export const revokeByHash = (tokenHash) =>
  prisma.refreshToken.updateMany({ where: { tokenHash, revokedAt: null }, data: { revokedAt: new Date() } });

export const revokeAllForUser = (userId) =>
  prisma.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });

export const transaction = (fn) => prisma.$transaction(fn);