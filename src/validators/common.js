import { z } from 'zod';

// Paramètre d'URL /:id
export const idParam = z.object({ id: z.coerce.number().int().positive() });

// Pour les PATCH : au moins un champ doit être envoyé
export const nonEmpty = (schema) =>
  schema.refine((o) => Object.keys(o).length > 0, 'Aucun champ à modifier');