import express from 'express';
import dashboardController from './dashboard.controller.js';
import { authenticate, authorize } from '../../middlewares/auth.middleware.js';

const router = express.Router();

router.get('/user', authenticate, dashboardController.getUserDashboard);
router.get('/admin', authenticate, authorize('admin'), dashboardController.getAdminDashboard);

export default router;