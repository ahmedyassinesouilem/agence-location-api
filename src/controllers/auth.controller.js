import * as authService from '../services/auth.service.js';
import { REFRESH_COOKIE, cookieOptions, clearCookieOptions } from '../utils/refresh-token.js';

export const register = async (req, res) =>
  res.status(201).json(await authService.register(req.body));

export const login = async (req, res) => {
  const { accessToken, refreshToken, user } = await authService.login(req.body);
  res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions());
  res.json({ accessToken, user });
};

export const refresh = async (req, res) => {
  const { accessToken, refreshToken } = await authService.refresh(req.cookies?.[REFRESH_COOKIE]);
  res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions());
  res.json({ accessToken });
};

export const logout = async (req, res) => {
  await authService.logout(req.cookies?.[REFRESH_COOKIE]);
  res.clearCookie(REFRESH_COOKIE, clearCookieOptions());
  res.status(204).end();
};

export const logoutAll = async (req, res) => {
  await authService.logoutAll(req.user.id);
  res.clearCookie(REFRESH_COOKIE, clearCookieOptions());
  res.status(204).end();
};

export const me = (req, res) => res.json(req.user);

export const changePassword = async (req, res) => {
  await authService.changePassword(req.user.id, req.body);
  res.clearCookie(REFRESH_COOKIE, clearCookieOptions());
  res.json({ message: 'Mot de passe modifié, reconnectez-vous' });
};