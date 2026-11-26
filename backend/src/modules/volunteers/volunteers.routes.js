import express from 'express';
import volunteersController from './volunteers.controller.js';
import { authenticate, authorize } from '../../middlewares/auth.middleware.js';

const router = express.Router();

// Opportunities
router.use(authenticate);

router.get('/opportunities', volunteersController.getOpportunities);
router.post('/opportunities', authorize('admin'), volunteersController.createOpportunity);
router.patch('/opportunities/:id/status', authorize('admin'), volunteersController.updateOpportunityStatus);
router.get('/opportunities/:id', volunteersController.getOpportunityById);
router.post('/opportunities/:id/apply', volunteersController.applyForOpportunity);

// Applications
router.get('/applications', authorize('admin'), volunteersController.getAllApplications);
router.get('/applications/my', volunteersController.getMyApplications);
router.patch('/applications/:id/status', authorize('admin'), volunteersController.updateApplicationStatus);

export default router;
