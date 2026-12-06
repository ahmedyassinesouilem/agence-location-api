import { z } from 'zod';
import { email, name, password } from './auth.validator.js';
import { nonEmpty } from './common.js';

// Les clients se gèrent via /api/customers (ils ont un profil associé)
const staffRole = z.enum(['ADMIN', 'EMPLOYEE']);

export const createUserSchema = z.object({
  name,
  email,
  password,
  role: staffRole.default('EMPLOYEE'),
  maxCars: z.number().int().min(0).default(0),
});

// Le mot de passe ne se modifie pas ici (il y a /auth/change-password)
export const updateUserSchema = nonEmpty(
  z.object({
    name: name.optional(),
    email: email.optional(),
    role: staffRole.optional(),
    maxCars: z.number().int().min(0).optional(),
  })
);