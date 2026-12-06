import { z } from 'zod';

const id = z.number().int().positive();
const queryId = z.coerce.number().int().positive();

export const createRentalSchema = z
  .object({
    vehicleId: id,
    customerId: id.optional(), // réservé au personnel : un client ne peut réserver que pour lui-même
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
  })
  .refine((d) => d.endDate > d.startDate, {
    message: 'La date de fin doit être après la date de début',
    path: ['endDate'],
  });

export const listRentalsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  customerId: queryId.optional(),
  vehicleId: queryId.optional(),
  status: z.enum(['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED']).optional(),
});

export const recentQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(5),
});