import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../errors/AppError.js';
import * as userRepository from '../repositories/user.repository.js';

// Vérifie le token et charge l'utilisateur dans req.user
export const protect = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw new AppError('Non authentifié', 401);

  const { id } = jwt.verify(header.slice(7), env.JWT_SECRET); // token invalide ou expiré -> errorHandler
  const user = await userRepository.findById(id);
  if (!user) throw new AppError('Utilisateur introuvable', 401);

  req.user = user;
  next();
};

// Vérifie le rôle : authorize('ADMIN', 'EMPLOYEE')
export const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : next(new AppError('Accès refusé', 403));