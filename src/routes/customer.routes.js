import { Router } from 'express';
import { protect, authorize } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { idParam } from '../validators/common.js';
import {
  createCustomerSchema, replaceCustomerSchema, updateCustomerSchema, listCustomersQuerySchema,
} from '../validators/customer.validator.js';
import * as c from '../controllers/customer.controller.js';

const r = Router();
r.use(protect);

// Liste : admin et employé (l'employé ne voit que ses clients)
r.get('/', authorize('ADMIN', 'EMPLOYEE'), validate({ query: listCustomersQuerySchema }), c.list);

// Détail : le service vérifie qu'un client ne lit que son propre profil
r.get('/:id', validate({ params: idParam }), c.get);

r.post('/', authorize('ADMIN'), validate({ body: createCustomerSchema }), c.create);

// Modification : l'admin, ou le client pour son propre profil (vérifié dans le service)
r.put('/:id', authorize('ADMIN', 'CLIENT'), validate({ params: idParam, body: replaceCustomerSchema }), c.update);
r.patch('/:id', authorize('ADMIN', 'CLIENT'), validate({ params: idParam, body: updateCustomerSchema }), c.update);

r.delete('/:id', authorize('ADMIN'), validate({ params: idParam }), c.remove);

export default r;