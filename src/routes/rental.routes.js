import { Router } from 'express';
import { protect, authorize } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { idParam } from '../validators/common.js';
import {
  createRentalSchema, listRentalsQuerySchema, recentQuerySchema,
} from '../validators/rental.validator.js';
import * as c from '../controllers/rental.controller.js';

const r = Router();
r.use(protect);

// Lecture : chacun voit son périmètre (client = les siennes, employé = celles de ses voitures, admin = tout)
r.get('/', validate({ query: listRentalsQuerySchema }), c.list);
r.get('/recent', validate({ query: recentQuerySchema }), c.recent); // avant /:id
r.get('/:id', validate({ params: idParam }), c.get);

r.post('/', authorize('CLIENT', 'ADMIN', 'EMPLOYEE'), validate({ body: createRentalSchema }), c.create);

// Le périmètre (propriétaire, employé responsable) est vérifié dans le service
r.patch('/:id/cancel', validate({ params: idParam }), c.cancel);
r.patch('/:id/confirm', authorize('ADMIN', 'EMPLOYEE'), validate({ params: idParam }), c.confirm);
r.patch('/:id/complete', authorize('ADMIN', 'EMPLOYEE'), validate({ params: idParam }), c.complete);

export default r;