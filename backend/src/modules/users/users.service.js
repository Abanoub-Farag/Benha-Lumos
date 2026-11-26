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

export const changeUserRole = async (id, role, actor) => {
  if (!['user', 'admin'].includes(role)) throw new AppError('Role must be user or admin', 400);
  const userId = parseId(id);
  const existing = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true, isActive: true } });
  if (!existing) throw new AppError('User not found', 404);
  if (actor?.id === userId && role !== 'admin') throw new AppError('You cannot change your own administrator role', 400);
  if (existing.role === 'admin' && existing.isActive && role !== 'admin') {
    const activeAdmins = await prisma.user.count({ where: { role: 'admin', isActive: true } });
    if (activeAdmins <= 1) throw new AppError('Assign another active administrator before changing this role', 409);
  }
  return prisma.user.update({ where: { id: userId }, data: { role }, select: userFields });
};

export const changeUserStatus = async (id, isActive, actor) => {
  if (typeof isActive !== 'boolean') throw new AppError('isActive must be a boolean', 400);
  const userId = parseId(id);
  const existing = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true, isActive: true } });
  if (!existing) throw new AppError('User not found', 404);
  if (actor?.id === userId && !isActive) throw new AppError('You cannot deactivate your own account', 400);
  if (existing.role === 'admin' && existing.isActive && !isActive) {
    const activeAdmins = await prisma.user.count({ where: { role: 'admin', isActive: true } });
    if (activeAdmins <= 1) throw new AppError('Assign another active administrator before deactivating this account', 409);
  }
  return prisma.user.update({ where: { id: userId }, data: { isActive }, select: userFields });
};

export default { getAllUsers, getUser, changeUserRole, changeUserStatus };
