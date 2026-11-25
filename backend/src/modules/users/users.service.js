import prisma from '../../config/prisma.js';
import AppError from '../../utils/AppError.js';

const parseId = (id) => {
  const parsed = Number(id);
  if (!Number.isInteger(parsed) || parsed <= 0) throw new AppError('Invalid user ID', 400);
  return parsed;
};

const userFields = { id: true, name: true, email: true, role: true, isActive: true, phone: true, region: true, createdAt: true };

export const getAllUsers = () => prisma.user.findMany({
  select: userFields,
  orderBy: { createdAt: 'desc' }
});

export const getUser = async (id) => {
  const user = await prisma.user.findUnique({ where: { id: parseId(id) }, select: userFields });
  if (!user) throw new AppError('User not found', 404);
  return user;
};

export const changeUserRole = async (id, role) => {
  if (!['user', 'admin'].includes(role)) throw new AppError('Role must be user or admin', 400);
  return prisma.user.update({ where: { id: parseId(id) }, data: { role }, select: userFields });
};

export const changeUserStatus = async (id, isActive) => {
  if (typeof isActive !== 'boolean') throw new AppError('isActive must be a boolean', 400);
  return prisma.user.update({ where: { id: parseId(id) }, data: { isActive }, select: userFields });
};

export default { getAllUsers, getUser, changeUserRole, changeUserStatus };
