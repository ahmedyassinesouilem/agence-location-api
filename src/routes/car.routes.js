import { Router } from 'express';
import { protect, authorize } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { idParam } from '../validators/common.js';
import {
  createCarSchema, replaceCarSchema, updateCarSchema, assignCarSchema, listCarsQuerySchema,
} from '../validators/car.validator.js';
import * as c from '../controllers/car.controller.js';

const r = Router();
r.use(protect);

// Lecture : tous les utilisateurs connectés
r.get('/', validate({ query: listCarsQuerySchema }), c.list);
r.get('/:id', validate({ params: idParam }), c.get);

// Écriture : l'admin crée et assigne ; l'employé modifie seulement ses voitures (vérifié dans le service)
r.post('/', authorize('ADMIN'), validate({ body: createCarSchema }), c.create);
r.put('/:id', authorize('ADMIN', 'EMPLOYEE'), validate({ params: idParam, body: replaceCarSchema }), c.update);
r.patch('/:id', authorize('ADMIN', 'EMPLOYEE'), validate({ params: idParam, body: updateCarSchema }), c.update);
r.patch('/:id/assign', authorize('ADMIN'), validate({ params: idParam, body: assignCarSchema }), c.assign);

// Suppression : admin uniquement
r.delete('/:id', authorize('ADMIN'), validate({ params: idParam }), c.remove);

export default r;