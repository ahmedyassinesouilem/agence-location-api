import crypto from 'node:crypto';
import { env } from '../config/env.js';

export const REFRESH_COOKIE = 'refreshToken';
const DAY_MS = 86_400_000;

export const generateRefreshToken = () => crypto.randomBytes(48).toString('hex');
export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
export const refreshExpiry = () => new Date(Date.now() + env.REFRESH_TOKEN_DAYS * DAY_MS);

export const cookieOptions = () => ({
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api/auth',
  maxAge: env.REFRESH_TOKEN_DAYS * DAY_MS,
});


export const clearCookieOptions = () => {
  const { maxAge, ...options } = cookieOptions();
  return options;
};