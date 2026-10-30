import * as notificationsService from './notifications.service.js';

export const getNotifications = async (req, res, next) => {
  try {
    // Get notifications controller stub
    res.status(200).json({ message: 'Get notifications endpoint stub' });
  } catch (error) {
    next(error);
  }
};

export const markAsRead = async (req, res, next) => {
  try {
    // Mark notification as read controller stub
    res.status(200).json({ message: 'Mark notification as read endpoint stub' });
  } catch (error) {
    next(error);
  }
};

export const deleteNotification = async (req, res, next) => {
  try {
    // Delete notification controller stub
    res.status(200).json({ message: 'Delete notification endpoint stub' });
  } catch (error) {
    next(error);
  }
};

export default {
  getNotifications,
  markAsRead,
  deleteNotification
};
