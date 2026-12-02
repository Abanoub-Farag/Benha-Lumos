import prisma from '../../config/prisma.js';

const validateNotificationId = (id) => {
  const notificationId = Number(id);

  if (!Number.isInteger(notificationId) || notificationId <= 0) {
    const error = new Error('Invalid notification ID');
    error.statusCode = 400;
    throw error;
  }

  return notificationId;
};

export const getUserNotifications = async (userId) => {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });
};

export const markNotificationRead = async (id, userId) => {
  const notificationId = validateNotificationId(id);

  const notification = await prisma.notification.findFirst({
    where: { id: notificationId, userId },
  });

  if (!notification) {
    const error = new Error('Notification not found');
    error.statusCode = 404;
    throw error;
  }

  return prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true },
  });
};

export const removeNotification = async (id, userId) => {
  const notificationId = validateNotificationId(id);

  const notification = await prisma.notification.findFirst({
    where: { id: notificationId, userId },
  });

  if (!notification) {
    const error = new Error('Notification not found');
    error.statusCode = 404;
    throw error;
  }

  return prisma.notification.delete({
    where: { id: notificationId },
  });
};
export const markAllNotificationsRead = async (userId) => {
  return prisma.notification.updateMany({
    where: {
      userId,
      isRead: false,
    },
    data: {
      isRead: true,
    },
  });
};
// Create a notification for a specific user
export const createUserNotification = async ({
  userId,
  title,
  message,
  type = 'system',
}) => {
  return prisma.notification.create({
    data: {
      userId,
      title,
      message,
      type,
    },
  });
};

// Notify all admin accounts
export const notifyAdmins = async ({
  title,
  message,
  type = 'system',
}) => {
  const admins = await prisma.user.findMany({
    where: {
      role: 'admin',
    },
    select: {
      id: true,
    },
  });

  if (!admins.length) return [];

  return prisma.notification.createMany({
    data: admins.map((admin) => ({
      userId: admin.id,
      title,
      message,
      type,
    })),
  });
};
export default {
  getUserNotifications,
  markNotificationRead,
  removeNotification,
  markAllNotificationsRead,
  createUserNotification,
  notifyAdmins,
};