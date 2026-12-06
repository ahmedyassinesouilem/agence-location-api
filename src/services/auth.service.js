import { AppError } from '../errors/AppError.js';
import * as userRepository from '../repositories/user.repository.js';
import * as tokenRepository from '../repositories/refreshToken.repository.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signAccessToken } from '../utils/jwt.js';
import { generateRefreshToken, hashToken, refreshExpiry } from '../utils/refresh-token.js';

// Crée un refresh token (hash en base) et un access token
const issueTokens = async (user, db) => {
  const refreshToken = generateRefreshToken();
  await tokenRepository.create(
    { userId: user.id, tokenHash: hashToken(refreshToken), expiresAt: refreshExpiry() },
    db
  );
  return { accessToken: signAccessToken(user), refreshToken };
};

export const register = async ({ firstName, lastName, email, password, phone, driverLicense }) => {
  // Email ou permis déjà utilisé -> erreur Prisma P2002, transformée en 409 par errorHandler
  const user = await userRepository.createClient({
    firstName,
    lastName,
    email,
    passwordHash: await hashPassword(password),
    phone,
    driverLicense,
  });
  return { user };
};

export const login = async ({ email, password }) => {
  const found = await userRepository.findByEmail(email);
  // Même message dans tous les cas : on ne révèle pas si l'email existe
  if (!found || !(await verifyPassword(found.password, password)))
    throw new AppError('Identifiants incorrects', 401);

  const user = await userRepository.findById(found.id); // version sans mot de passe
  return { ...(await issueTokens(user)), user };
};

// Rotation : à chaque refresh, l'ancien token est révoqué et un nouveau est émis
export const refresh = async (rawToken) => {
  if (!rawToken) throw new AppError('Refresh token manquant', 401);

  const stored = await tokenRepository.findByHash(hashToken(rawToken));
  if (!stored) throw new AppError('Session invalide', 401);

  // Token déjà révoqué mais présenté à nouveau : possible vol -> on coupe toutes les sessions
  if (stored.revokedAt) {
    await tokenRepository.revokeAllForUser(stored.userId);
    throw new AppError('Session invalide, reconnectez-vous', 401);
  }
  if (stored.expiresAt < new Date()) throw new AppError('Session expirée', 401);

  const user = await userRepository.findById(stored.userId);
  if (!user) throw new AppError('Utilisateur introuvable', 401);

  return tokenRepository.transaction(async (tx) => {
    const { count } = await tokenRepository.revokeIfActive(stored.id, tx);
    if (count === 0) throw new AppError('Session invalide', 401); // requête concurrente
    return issueTokens(user, tx);
  });
};

export const logout = async (rawToken) => {
  if (rawToken) await tokenRepository.revokeByHash(hashToken(rawToken));
};

export const logoutAll = (userId) => tokenRepository.revokeAllForUser(userId);

export const changePassword = async (userId, { currentPassword, newPassword }) => {
  const found = await userRepository.findByIdWithPassword(userId);
  if (!(await verifyPassword(found.password, currentPassword)))
    throw new AppError('Mot de passe actuel incorrect', 400);

  await userRepository.updatePassword(userId, await hashPassword(newPassword));
  await tokenRepository.revokeAllForUser(userId); // les autres appareils doivent se reconnecter
};