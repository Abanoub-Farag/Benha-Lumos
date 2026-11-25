import express from 'express';
import campaignsController from './campaigns.controller.js';
import { authenticate, authorize } from '../../middlewares/auth.middleware.js';

const router = express.Router();

router.use(authenticate);

router.get('/', campaignsController.getCampaigns);
router.get('/stats', authorize('admin'), campaignsController.getCampaignStats);
router.get('/mine', campaignsController.getMyCampaigns);
router.get('/:id', campaignsController.getCampaignById);
router.post('/', authorize('admin'), campaignsController.createCampaign);
router.put('/:id', authorize('admin'), campaignsController.updateCampaign);
router.patch('/:id/status', authorize('admin'), campaignsController.changeCampaignStatus);
router.delete('/:id', authorize('admin'), campaignsController.deleteCampaign);

export default router;
