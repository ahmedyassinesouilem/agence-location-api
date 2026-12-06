import argon2 from 'argon2';

export const hashPassword = (password) => argon2.hash(password, { type: argon2.argon2id });

// Retourne false au lieu de planter si le hash est invalide (ex. ancien hash bcrypt)
export const verifyPassword = async (hash, password) => {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
};