import { Router } from 'express';
import { protect, authorize } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { idParam } from '../validators/common.js';
import { createUserSchema, updateUserSchema } from '../validators/user.validator.js';
import * as c from '../controllers/user.controller.js';

const r = Router();
r.use(protect, authorize('ADMIN')); // toutes les routes sont réservées à l'admin

r.get('/', c.list);
r.post('/', validate({ body: createUserSchema }), c.create);
r.get('/:id', validate({ params: idParam }), c.get);
r.patch('/:id', validate({ params: idParam, body: updateUserSchema }), c.update);
r.delete('/:id', validate({ params: idParam }), c.remove);

export default r;