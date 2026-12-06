import { Router } from 'express';
import { protect } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { registerSchema, loginSchema, changePasswordSchema } from '../validators/auth.validator.js';
import * as c from '../controllers/auth.controller.js';
import { loginLimiter, registerLimiter } from '../middlewares/rateLimiter.js';

const r = Router();
r.post('/register', registerLimiter, validate({ body: registerSchema }), c.register);
r.post('/login', loginLimiter, validate({ body: loginSchema }), c.login);
r.post('/refresh', c.refresh);
r.post('/logout', c.logout);
r.post('/logout-all', protect, c.logoutAll);
r.get('/me', protect, c.me);
r.patch('/change-password', protect, validate({ body: changePasswordSchema }), c.changePassword);

export default r;