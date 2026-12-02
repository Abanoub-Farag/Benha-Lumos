import * as notificationsService from './notifications.service.js';

export const getNotifications = async (req, res, next) => {
  try {
    const notifications = await notificationsService.getUserNotifications(
      req.user.id
    );

    res.status(200).json(notifications);
  } catch (error) {
    next(error);
  }
};

export const markAsRead = async (req, res, next) => {
  try {
    const notification = await notificationsService.markNotificationRead(
      req.params.id,
      req.user.id
    );

    res.status(200).json(notification);
  } catch (error) {
    next(error);
  }
};

export const deleteNotification = async (req, res, next) => {
  try {
    await notificationsService.removeNotification(
      req.params.id,
      req.user.id
    );

    res.status(200).json({ message: 'Notification deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const markAllAsRead = async (req, res, next) => {
  try {
    const result = await notificationsService.markAllNotificationsRead(
      req.user.id
    );

    res.status(200).json({
      message: 'All notifications marked as read',
      count: result.count,
    });
  } catch (error) {
    next(error);
  }
};
export default {
  getNotifications,
  markAsRead,
  deleteNotification,
  markAllAsRead,
};