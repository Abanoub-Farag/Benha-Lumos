import express from 'express';
import dashboardController from './dashboard.controller.js';

const router = express.Router();

router.get('/user', dashboardController.getUserDashboard);
router.get('/admin', dashboardController.getAdminDashboard);

export default router;
