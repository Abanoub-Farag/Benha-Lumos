import express from 'express';
import notificationsController from './notifications.controller.js';
import { authenticate } from '../../middlewares/auth.middleware.js';


const router = express.Router();


router.get('/', authenticate, notificationsController.getNotifications);
router.patch('/read-all', authenticate, notificationsController.markAllAsRead);
router.patch('/:id/read', authenticate, notificationsController.markAsRead);
router.delete('/:id', authenticate, notificationsController.deleteNotification);

export default router;
