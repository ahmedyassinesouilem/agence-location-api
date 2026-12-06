import { z } from 'zod';

export const email = z.string().trim().toLowerCase().email('Email invalide');
export const name = z.string().trim().min(2, '2 caractères minimum').max(100);
export const password = z.string().min(8, '8 caractères minimum').max(72, '72 caractères maximum');

// Pas de champ "role" : l'inscription publique créera toujours un CLIENT
export const registerSchema = z.object({ firstName: name, lastName: name, email,password , phone : z.string().trim().min(6, 'Telephone invalide').max(20).optional(),
  driverLicense : z.string().trim().min(6, 'Permis invalide').max(30).optional()
 });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Mot de passe requis'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: password,
});