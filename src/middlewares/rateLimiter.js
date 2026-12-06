import rateLimit from 'express-rate-limit';

const WINDOW = 15 * 60 * 1000; // 15 minutes

export const loginLimiter = rateLimit({
  windowMs: WINDOW,
  limit: 5,
  skipSuccessfulRequests: true, // une connexion réussie ne consomme pas de tentative
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { status: 'error', message: 'Trop de tentatives, réessayez dans 15 minutes' },
});

export const registerLimiter = rateLimit({
  windowMs: WINDOW,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { status: 'error', message: "Trop d'inscriptions, réessayez plus tard" },
});