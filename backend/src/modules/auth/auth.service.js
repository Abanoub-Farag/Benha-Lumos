import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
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
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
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
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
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

export const resetPassword = async (data) => {
  return { message: 'Password reset link sent if account exists' };
};

export default {
  register,
  login,
  logout,
  resetPassword
};
