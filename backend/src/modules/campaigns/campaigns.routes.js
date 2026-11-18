import express from 'express';
import campaignsController from './campaigns.controller.js';

const router = express.Router();

router.get('/', campaignsController.getCampaigns);

export default router;