import express from 'express';
import donationsController from './donations.controller.js';
import { authenticate, authorize } from '../../middlewares/auth.middleware.js';

const router = express.Router();

router.use(authenticate);

router.get('/', donationsController.getDonations);
router.post('/', donationsController.createDonation);
router.get('/:id', donationsController.getDonationById);
router.patch('/:id/status', authorize('admin'), donationsController.updateDonationStatus);

export default router;
