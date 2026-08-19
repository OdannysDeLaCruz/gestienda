import bcrypt from "bcryptjs";

// Solo lo usan los superadmins (login Credentials). Los tenderos entran por
// Google y nunca tienen `passwordHash`.

const SALT_ROUNDS = 12;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export async function verifyPassword(
  plain: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
