import { z } from 'zod';
import { nonEmpty } from './common.js';

const brand = z.string().trim().min(1, 'Marque requise');
const model = z.string().trim().min(1, 'Modèle requis');
const plate = z.string().trim().toUpperCase().min(3, 'Plaque invalide');
const pricePerDay = z.number().positive('Le prix doit être strictement positif');
const status = z.enum(['AVAILABLE', 'MAINTENANCE']);
const category = z.enum(['ECONOMY', 'COMPACT', 'SUV', 'LUXURY']);
const year = z
  .number()
  .int()
  .min(1990, 'Année invalide')
  .max(new Date().getFullYear() + 1, 'Année invalide');

// POST : création (admin), avec assignation possible à un employé
export const createCarSchema = z.object({
  brand, model, plate, year, pricePerDay,
  category: category.default('ECONOMY'),
  status: status.default('AVAILABLE'),
  managerId: z.number().int().positive().nullable().optional(),
});

// PUT : tous les champs sont obligatoires (remplacement complet)
export const replaceCarSchema = z.object({
  brand, model, plate, category, year, pricePerDay, status,
});

// PATCH : au moins un champ. Pas de managerId : l'assignation passe par /assign
export const updateCarSchema = nonEmpty(
  z.object({
    brand: brand.optional(),
    model: model.optional(),
    plate: plate.optional(),
    category: category.optional(),
    year: year.optional(),
    pricePerDay: pricePerDay.optional(),
    status: status.optional(),
  })
);

export const assignCarSchema = z.object({
  employeeId: z.number().int().positive().nullable(), // null = désassigner
});

// GET /api/vehicles?brand=Toyota&category=SUV&maxPrice=100&page=1&limit=10&sortBy=pricePerDay&order=asc
export const listCarsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  brand: z.string().trim().min(1).optional(),
  category: category.optional(),
  maxPrice: z.coerce.number().positive().optional(),
  status: status.optional(),
  mine: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  sortBy: z.enum(['pricePerDay', 'year', 'brand', 'createdAt']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('asc'),
});