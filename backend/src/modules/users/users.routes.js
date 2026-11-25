import express from 'express';
import usersController from './users.controller.js';
import { authenticate, authorize } from '../../middlewares/auth.middleware.js';

const router = express.Router();

router.use(authenticate, authorize('admin'));

router.get('/', usersController.getUsers);
router.get('/:id', usersController.getUserById);
router.patch('/:id/role', usersController.updateUserRole);
router.patch('/:id/status', usersController.updateUserStatus);

export default router;
