import { z } from 'zod';
import { email, name, password } from './auth.validator.js';
import { nonEmpty } from './common.js';

const phone = z.string().trim().min(6, 'Téléphone invalide').max(20);
const driverLicense = z.string().trim().min(4, 'Permis invalide').max(30);

// POST (admin) : crée un compte client avec son profil
export const createCustomerSchema = z.object({
  firstName: name,
  lastName: name,
  email,
  password,
  phone: phone.optional(),
  driverLicense: driverLicense.optional(),
});

// PUT : remplacement complet (phone et driverLicense absents = vidés)
// .strict() : un champ inconnu comme "role" est refusé avec un 400
export const replaceCustomerSchema = z
  .object({
    firstName: name,
    lastName: name,
    email,
    phone: phone.nullable().default(null),
    driverLicense: driverLicense.nullable().default(null),
  })
  .strict();

// PATCH : au moins un champ
export const updateCustomerSchema = nonEmpty(
  z
    .object({
      firstName: name.optional(),
      lastName: name.optional(),
      email: email.optional(),
      phone: phone.nullable().optional(),
      driverLicense: driverLicense.nullable().optional(),
    })
    .strict()
);

export const listCustomersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().min(1).optional(), // cherche dans le prénom, le nom et l'email
});