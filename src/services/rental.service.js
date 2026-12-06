import { AppError } from '../errors/AppError.js';
import * as carRepository from '../repositories/car.repository.js';
import * as customerRepository from '../repositories/customer.repository.js';
import * as rentalRepository from '../repositories/rental.repository.js';

const DAY_MS = 86_400_000;

// Qui voit quoi : client = ses réservations, employé = celles de ses voitures, admin = tout
const scopeFor = (user) => {
  if (user.role === 'CLIENT') return { customerId: user.customer?.id ?? -1 };
  if (user.role === 'EMPLOYEE') return { car: { managerId: user.id } };
  return {};
};

const pagination = (q, total) => ({
  page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit),
});

export const list = async (user, q) => {
  // On ne fait pas confiance au customerId envoyé : un client ne peut pas filtrer sur un autre
  if (user.role === 'CLIENT' && q.customerId && q.customerId !== user.customer?.id)
    throw new AppError('Accès refusé', 403);

  const where = {
    ...scopeFor(user),
    ...(q.vehicleId && { carId: q.vehicleId }),
    ...(q.status && { status: q.status }),
    ...(q.customerId && user.role !== 'CLIENT' && { customerId: q.customerId }),
  };
  const [data, total] = await rentalRepository.findPage({
    where, skip: (q.page - 1) * q.limit, take: q.limit,
  });
  return { data, pagination: pagination(q, total) };
};

export const recent = (user, limit) => rentalRepository.findRecent(scopeFor(user), limit);

// Hors périmètre = 404 (on ne révèle pas l'existence d'une réservation d'un autre)
export const get = async (user, id) => {
  const rental = await rentalRepository.findFirst({ id, ...scopeFor(user) });
  if (!rental) throw new AppError('Réservation introuvable', 404);
  return rental;
};

// Le client réserve pour lui-même ; le personnel doit préciser le client
const resolveCustomerId = (user, customerId) => {
  if (user.role === 'CLIENT') {
    const own = user.customer?.id;
    if (!own) throw new AppError('Profil client introuvable', 403);
    if (customerId && customerId !== own) throw new AppError('Accès refusé', 403);
    return own;
  }
  if (!customerId) throw new AppError('customerId requis', 400);
  return customerId;
};

export const create = async (user, { vehicleId, customerId, startDate, endDate }) => {
  const resolvedCustomerId = resolveCustomerId(user, customerId);

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  if (startDate < today) throw new AppError('La date de début est dans le passé', 400);

  if (!(await customerRepository.findFirst({ id: resolvedCustomerId })))
    throw new AppError('Client introuvable', 404);

  return rentalRepository.transaction(async (tx) => {
    // 1) verrou sur la voiture : les autres réservations de cette voiture attendent ici
    await carRepository.lockById(vehicleId, tx);

    // 2) vérifications, avec des données à jour
    const car = await carRepository.findById(vehicleId, tx);
    if (!car) throw new AppError('Véhicule introuvable', 404);
    if (user.role === 'EMPLOYEE' && car.managerId !== user.id)
      throw new AppError('Cette voiture ne fait pas partie de votre quota', 403);
    if (car.status !== 'AVAILABLE') throw new AppError('Véhicule indisponible', 409);

    if (await rentalRepository.findOverlapping(vehicleId, startDate, endDate, tx))
      throw new AppError('Véhicule déjà réservé sur cette période', 409);

    // 3) prix = nombre de jours (arrondi au-dessus, minimum 1) x prix journalier
    const days = Math.ceil((endDate - startDate) / DAY_MS);
    const totalPrice = Math.round(days * Number(car.pricePerDay) * 100) / 100;

    // 4) enregistrement avec le statut PENDING (valeur par défaut)
    return rentalRepository.create(
      { customerId: resolvedCustomerId, carId: vehicleId, startDate, endDate, totalPrice },
      tx
    );
  });
};

// Changement de statut : on vérifie le droit d'accès, on verrouille la voiture,
// on relit la réservation à jour, puis on applique la règle de transition.
const changeStatus = async (user, id, decide) => {
  const found = await get(user, id);
  return rentalRepository.transaction(async (tx) => {
    await carRepository.lockById(found.carId, tx);
    const rental = await rentalRepository.findById(id, tx);
    const nextStatus = await decide(rental, tx);
    return rentalRepository.updateStatus(id, nextStatus, tx);
  });
};

export const confirm = (user, id) =>
  changeStatus(user, id, async (rental, tx) => {
    if (rental.status !== 'PENDING')
      throw new AppError(`Seule une réservation PENDING peut être confirmée (statut actuel : ${rental.status})`, 409);
    if (rental.car.status !== 'AVAILABLE') throw new AppError('Véhicule indisponible', 409);
    if (await rentalRepository.findOverlapping(rental.carId, rental.startDate, rental.endDate, tx, rental.id))
      throw new AppError('Véhicule déjà réservé sur cette période', 409);
    return 'CONFIRMED';
  });

export const complete = (user, id) =>
  changeStatus(user, id, async (rental) => {
    if (rental.status !== 'CONFIRMED')
      throw new AppError(`Seule une réservation CONFIRMED peut être terminée (statut actuel : ${rental.status})`, 409);
    return 'COMPLETED';
  });

export const cancel = (user, id) =>
  changeStatus(user, id, async (rental) => {
    if (!['PENDING', 'CONFIRMED'].includes(rental.status))
      throw new AppError(`Une réservation ${rental.status} ne peut plus être annulée`, 409);
    if (user.role === 'CLIENT' && rental.startDate <= new Date())
      throw new AppError('Une location commencée ne peut plus être annulée par le client', 409);
    return 'CANCELLED';
  });