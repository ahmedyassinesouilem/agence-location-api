import * as statisticsRepository from '../repositories/statistics.repository.js';
import * as carRepository from '../repositories/car.repository.js';

const DAY_MS = 86_400_000;

export const general = async () => {
  const [totalVehicles, availableVehicles, totalCustomers, totalReservations, ongoingReservations] =
    await statisticsRepository.generalCounts(new Date());
  return { totalVehicles, availableVehicles, totalCustomers, totalReservations, ongoingReservations };
};

export const reservations = async (year) => {
  const from = new Date(Date.UTC(year, 0, 1));
  const to = new Date(Date.UTC(year + 1, 0, 1));
  const [total, revenue, periods, top, byStatus] = await statisticsRepository.yearStats(from, to);

  const totalDays = periods.reduce((sum, p) => sum + (p.endDate - p.startDate) / DAY_MS, 0);
  const averageDurationDays = periods.length ? Math.round((totalDays / periods.length) * 100) / 100 : null;

  let mostBookedVehicle = null;
  if (top.length > 0) {
    const car = await carRepository.findById(top[0].carId);
    mostBookedVehicle = {
      id: car.id, brand: car.brand, model: car.model, plate: car.plate,
      reservations: top[0]._count._all,
    };
  }

  return {
    year,
    totalReservations: total,
    revenue: Number(revenue._sum.totalPrice ?? 0),
    averageDurationDays,
    mostBookedVehicle,
    byStatus: Object.fromEntries(byStatus.map((s) => [s.status, s._count._all])),
  };
};