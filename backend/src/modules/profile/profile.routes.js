import express from 'express';
import profileController from './profile.controller.js';

const router = express.Router();

router.get('/me', profileController.getProfile);
router.put('/me', profileController.updateProfile);
router.put('/me/preferences', profileController.updatePreferences);

export default router;
