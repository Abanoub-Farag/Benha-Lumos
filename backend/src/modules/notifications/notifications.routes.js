import express from 'express';
import notificationsController from './notifications.controller.js';

const router = express.Router();

router.get('/', notificationsController.getNotifications);
router.patch('/:id/read', notificationsController.markAsRead);
router.delete('/:id', notificationsController.deleteNotification);

export default router;
