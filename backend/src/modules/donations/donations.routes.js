import express from 'express';
import donationsController from './donations.controller.js';

const router = express.Router();

router.get('/', donationsController.getDonations);
router.post('/', donationsController.createDonation);
router.get('/:id', donationsController.getDonationById);
router.patch('/:id/status', donationsController.updateDonationStatus);

export default router;
