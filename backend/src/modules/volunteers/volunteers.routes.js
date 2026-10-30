import express from 'express';
import volunteersController from './volunteers.controller.js';

const router = express.Router();

// Opportunities
router.get('/opportunities', volunteersController.getOpportunities);
router.post('/opportunities', volunteersController.createOpportunity);
router.get('/opportunities/:id', volunteersController.getOpportunityById);
router.post('/opportunities/:id/apply', volunteersController.applyForOpportunity);

// Applications
router.get('/applications/my', volunteersController.getMyApplications);
router.patch('/applications/:id/status', volunteersController.updateApplicationStatus);

export default router;
