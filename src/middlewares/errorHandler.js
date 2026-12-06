import { ZodError } from 'zod';
import jwt from 'jsonwebtoken';
import { Prisma } from '@prisma/client';
import { AppError } from '../errors/AppError.js';

export const notFound = (req, res, next) =>
  next(new AppError(`Route introuvable : ${req.method} ${req.originalUrl}`, 404));

export const errorHandler = (err, req, res, next) => {
  let status = 500;
  let message = 'Erreur serveur';
  let details;

  if (err instanceof AppError) {
    ({ status, message, details } = err);
  } else if (err instanceof ZodError) {
    status = 400;
    message = 'Données invalides';
    details = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') { status = 409; message = 'Cette valeur existe déjà (champ unique)'; }
    else if (err.code === 'P2025') { status = 404; message = 'Ressource introuvable'; }
    else if (err.code === 'P2003') { status = 409; message = 'Opération impossible : des données liées existent'; }
  } else if (err instanceof jwt.TokenExpiredError) {
    status = 401; message = 'Token expiré';
  } else if (err instanceof jwt.JsonWebTokenError) {
    status = 401; message = 'Token invalide';
  } else if (err.type === 'entity.parse.failed') {
    status = 400; message = 'JSON invalide';
  }else if (err.type === 'entity.too.large') {
  status = 413; message = 'Corps de la requête trop volumineux';
}

  if (status === 500) console.error(err); // on ne cache pas les vraies erreurs serveur dans les logs
  res.status(status).json({ status: 'error', message, ...(details && { details }) });
};