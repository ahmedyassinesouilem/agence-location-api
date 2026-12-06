import { AppError } from '../errors/AppError.js';
import * as carRepository from '../repositories/car.repository.js';
import * as userRepository from '../repositories/user.repository.js';
import * as rentalRepository from '../repositories/rental.repository.js';

const isStaff = (user) => user.role !== 'CLIENT';

// Vérifie que l'employé existe et n'a pas atteint son quota
async function assertQuota(tx, employeeId, excludeCarId) {
  await userRepository.lockById(employeeId, tx);
  const employee = await userRepository.findEmployeeById(employeeId, tx);
  if (!employee) throw new AppError('Employé introuvable', 404);

  const count = await carRepository.countByManager(employeeId, excludeCarId, tx);
  if (count >= employee.maxCars)
    throw new AppError(`Quota atteint (${employee.maxCars} voiture(s) max)`, 400);
}

// Client : seulement les voitures disponibles, sans info sur l'employé responsable
export const list = async (user, q) => {
  const where = {};
  if (q.brand) where.brand = { contains: q.brand };
  if (q.category) where.category = q.category;
  if (q.maxPrice !== undefined) where.pricePerDay = { lte: q.maxPrice };

  if (user.role === 'CLIENT') {
    where.status = 'AVAILABLE';
  } else {
    if (q.status) where.status = q.status;
    if (q.mine && user.role === 'EMPLOYEE') where.managerId = user.id;
  }

  const [data, total] = await carRepository.findPage({
    where,
    orderBy: [{ [q.sortBy]: q.order }, { id: 'asc' }],
    skip: (q.page - 1) * q.limit,
    take: q.limit,
    withManager: isStaff(user),
  });

  return {
    data,
    pagination: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) },
  };
};

export const get = async (user, id) => {
  const car = await carRepository.findDetail(id, isStaff(user));
  if (!car || (user.role === 'CLIENT' && car.status !== 'AVAILABLE'))
    throw new AppError('Voiture introuvable', 404);
  return car;
};

export const create = (data) =>
  carRepository.transaction(async (tx) => {
    if (data.managerId) await assertQuota(tx, data.managerId);
    return carRepository.create(data, tx);
  });

// Sert pour PUT et PATCH. Un employé ne modifie que ses propres voitures.
export const update = async (user, id, data) => {
  const car = await carRepository.findById(id);
  if (!car) throw new AppError('Voiture introuvable', 404);
  if (user.role === 'EMPLOYEE' && car.managerId !== user.id)
    throw new AppError('Cette voiture ne fait pas partie de votre quota', 403);
  return carRepository.update(id, data);
};

export const assign = (id, employeeId) =>
  carRepository.transaction(async (tx) => {
    const car = await carRepository.findById(id, tx);
    if (!car) throw new AppError('Voiture introuvable', 404);
    if (employeeId) await assertQuota(tx, employeeId, id);
    return carRepository.update(id, { managerId: employeeId }, tx);
  });

export const remove = async (id) => {
  const car = await carRepository.findById(id);
  if (!car) throw new AppError('Voiture introuvable', 404);
  if (await rentalRepository.countActiveByCar(id))
    throw new AppError('Suppression impossible : une réservation est en cours pour cette voiture', 409);
  if (await rentalRepository.countByCar(id))
    throw new AppError(
      "Cette voiture a un historique de locations : passez-la en MAINTENANCE au lieu de la supprimer",
      409
    );
  await carRepository.remove(id);
};