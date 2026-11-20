import express from 'express';
import profileController from './profile.controller.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { updateProfileSchema } from '../../schemas/profile.schema.js';

const router = express.Router();

router.get('/me', authenticate, profileController.getProfile);
router.put('/me', authenticate, validate(updateProfileSchema), profileController.updateProfile);
router.put('/me/preferences', authenticate, profileController.updatePreferences);

export default router;
