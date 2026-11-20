import express from 'express';
import authController from './auth.controller.js';
import validate from '../../middlewares/validate.middleware.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { registerSchema, loginSchema, resetPasswordSchema } from '../../schemas/auth.schema.js';

const router = express.Router();

router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.post('/logout', authenticate, authController.logout);
router.post('/reset-password', validate(resetPasswordSchema), authController.resetPassword);

export default router;
