import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import prisma from '../../config/prisma.js';
import AppError from '../../utils/AppError.js';

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is missing');
}

export const register = async (userData) => {
  const { email, password, firstName, lastName, name, role } = userData;
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail }
  });

  if (existingUser) {
    throw new AppError('Email is already registered', 400);
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const fullName = (
    name ||
    `${firstName || ''} ${lastName || ''}`.trim() ||
    'User'
  ).trim();

  // Role defaults to "user"
  const userRole = role === 'admin' ? 'admin' : 'user';

  const user = await prisma.user.create({
    data: {
      name: fullName,
      email: normalizedEmail,
      passwordHash,
      role: userRole,
      isActive: true
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true
    }
  });

  const token = jwt.sign(
    { userId: user.id, role: user.role },
    JWT_SECRET,
    { jwtid: randomUUID(), expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );

  return {
    token,
    user
  };
};

export const login = async (credentials) => {
  const { email, password } = credentials;
  const normalizedEmail = (email || '').trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail }
  });

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isValidPassword = await bcrypt.compare(password, user.passwordHash);
  if (!isValidPassword) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!user.isActive) {
    throw new AppError('Account is inactive. Please contact support.', 403);
  }

  const token = jwt.sign(
    { userId: user.id, role: user.role },
    JWT_SECRET,
    { jwtid: randomUUID(), expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  };
};

export const logout = async (token) => {
  if (!token) {
    throw new AppError('Token is required for logout', 400);
  }

  const existing = await prisma.revokedToken.findUnique({
    where: { token }
  });

  if (!existing) {
    await prisma.revokedToken.create({
      data: {
        token,
        revokedAt: new Date()
      }
    });
  }

  return true;
};

const resetTokens = new Map();
const RESET_TTL_MS = 30 * 60 * 1000;
const hashResetToken = (token) => createHash('sha256').update(token).digest('hex');

export const resetPassword = async (data) => {
  if (data.email) {
    const email = data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    const result = { message: 'Password reset link sent if account exists' };
    if (!user) return result;

    const token = randomBytes(32).toString('base64url');
    resetTokens.set(hashResetToken(token), { userId: user.id, expiresAt: Date.now() + RESET_TTL_MS });
    // Email delivery is intentionally not configured yet. Make the link available only in dev.
    if (process.env.NODE_ENV !== 'production') result.resetToken = token;
    return result;
  }

  const tokenHash = hashResetToken(data.token);
  const entry = resetTokens.get(tokenHash);
  if (!entry || entry.expiresAt <= Date.now()) {
    resetTokens.delete(tokenHash);
    throw new AppError('Reset link is invalid or expired', 400);
  }

  const passwordHash = await bcrypt.hash(data.password, 10);
  await prisma.user.update({ where: { id: entry.userId }, data: { passwordHash } });
  resetTokens.delete(tokenHash);
  return { message: 'Password updated successfully' };
};

export default {
  register,
  login,
  logout,
  resetPassword
};
