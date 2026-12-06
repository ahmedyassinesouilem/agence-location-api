import bcrypt from 'bcryptjs';
import { AppError } from '../errors/AppError.js';
import * as userRepository from '../repositories/user.repository.js';

export const list = (role) => userRepository.findMany(role);

export const get = async (id) => {
  const user = await userRepository.findByIdWithCarCount(id);
  if (!user) throw new AppError('Utilisateur introuvable', 404);
  return user;
};

export const create = async ({ password, ...data }) =>
  userRepository.create({ ...data, password: await hashPassword(password) });

export const update = async (currentUser, id, data) => {
  const target = await get(id); // 404 si inexistant
  if (target.role === 'CLIENT')
    throw new AppError('Les clients se gèrent via /api/customers', 400);
  const role = data.role ?? target.role;
  const maxCars = data.maxCars ?? target.maxCars;
  const carCount = target._count.managedCars;

  if (id === currentUser.id && role !== currentUser.role)
    throw new AppError('Vous ne pouvez pas changer votre propre rôle', 400);
  if (role !== 'EMPLOYEE' && carCount > 0)
    throw new AppError(`Cet utilisateur gère ${carCount} voiture(s) : désassignez-les d'abord`, 400);
  if (role === 'EMPLOYEE' && maxCars < carCount)
    throw new AppError(`Il gère déjà ${carCount} voiture(s)`, 400);

  return userRepository.update(id, data);
};

export const remove = async (currentUser, id) => {
  if (id === currentUser.id) throw new AppError('Vous ne pouvez pas supprimer votre propre compte', 400);
  // inexistant -> P2025 (404) ; client avec locations -> P2003 (409), gérés par errorHandler
  await userRepository.remove(id);
};
