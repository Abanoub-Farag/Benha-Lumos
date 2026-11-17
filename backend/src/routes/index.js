import express from 'express';

import authRoutes from '../modules/auth/auth.routes.js';
import campaignsRoutes from '../modules/campaigns/campaigns.routes.js';
import dashboardRoutes from '../modules/dashboard/dashboard.routes.js';
import donationsRoutes from '../modules/donations/donations.routes.js';
import notificationsRoutes from '../modules/notifications/notifications.routes.js';
import profileRoutes from '../modules/profile/profile.routes.js';
import requestsRoutes from '../modules/requests/requests.routes.js';
import usersRoutes from '../modules/users/users.routes.js';
import volunteersRoutes from '../modules/volunteers/volunteers.routes.js';

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/campaigns', campaignsRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/donations', donationsRoutes);
router.use('/notifications', notificationsRoutes);
router.use('/profile', profileRoutes);
router.use('/requests', requestsRoutes);
router.use('/users', usersRoutes);
router.use('/volunteers', volunteersRoutes);

export default router;