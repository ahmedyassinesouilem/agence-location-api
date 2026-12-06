import { Router } from 'express';
import { protect, authorize } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { yearQuerySchema } from '../validators/statistics.validator.js';
import * as c from '../controllers/statistics.controller.js';

const r = Router();
r.use(protect, authorize('ADMIN'));

r.get('/general', c.general);
r.get('/reservations', validate({ query: yearQuerySchema }), c.reservations);

export default r;