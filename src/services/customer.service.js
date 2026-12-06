import { AppError } from '../errors/AppError.js';
import * as customerRepository from '../repositories/customer.repository.js';
import * as userRepository from '../repositories/user.repository.js';
import * as rentalRepository from '../repositories/rental.repository.js';
import { hashPassword } from '../utils/password.js';

// Un employé ne voit que les clients ayant une location sur l'une de ses voitures
const scopeFor = (user) =>
  user.role === 'EMPLOYEE' ? { rentals: { some: { car: { managerId: user.id } } } } : {};

export const list = async (user, q) => {
  const where = { ...scopeFor(user) };
  if (q.search)
    where.OR = [
      { firstName: { contains: q.search } },
      { lastName: { contains: q.search } },
      { user: { email: { contains: q.search } } },
    ];

  const [data, total] = await customerRepository.findPage({
    where,
    skip: (q.page - 1) * q.limit,
    take: q.limit,
  });
  return {
    data,
    pagination: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) },
  };
};

export const get = async (user, id) => {
  // Un client n'accède qu'à son propre profil (403 sinon, qu'il existe ou non)
  if (user.role === 'CLIENT') {
    const customer = await customerRepository.findFirst({ id });
    if (!customer || customer.userId !== user.id) throw new AppError('Accès refusé', 403);
    return customer;
  }
  const customer = await customerRepository.findFirst({ id, ...scopeFor(user) });
  if (!customer) throw new AppError('Client introuvable', 404);
  return customer;
};

// L'admin crée un compte client (User + profil Customer en une seule opération)
export const create = async ({ password, ...data }) =>
  userRepository.createClient({ ...data, passwordHash: await hashPassword(password) });

// Sert pour PUT et PATCH. Les droits sont vérifiés par get().
export const update = async (user, id, { email, ...fields }) => {
  const customer = await get(user, id);

  // Le nom du compte (User.name) reste synchronisé avec prénom + nom
  const userData = {};
  if (email) userData.email = email;
  if (fields.firstName || fields.lastName)
    userData.name = `${fields.firstName ?? customer.firstName} ${fields.lastName ?? customer.lastName}`;

  return customerRepository.update(id, {
    ...fields,
    ...(Object.keys(userData).length > 0 && { user: { update: userData } }),
  });
};

export const remove = async (id) => {
  const customer = await customerRepository.findFirst({ id });
  if (!customer) throw new AppError('Client introuvable', 404);
  if (await rentalRepository.countActiveByCustomer(id))
    throw new AppError('Suppression impossible : ce client a une réservation en cours', 409);
  if (await rentalRepository.countByCustomer(id))
    throw new AppError('Ce client a un historique de locations : il ne peut pas être supprimé', 409);

  await userRepository.remove(customer.userId); // supprime aussi le profil et les sessions (cascade)
};