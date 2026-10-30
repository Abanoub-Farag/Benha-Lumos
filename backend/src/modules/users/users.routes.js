import express from 'express';
import usersController from './users.controller.js';

const router = express.Router();

router.get('/', usersController.getUsers);
router.get('/:id', usersController.getUserById);
router.patch('/:id/role', usersController.updateUserRole);
router.patch('/:id/status', usersController.updateUserStatus);

export default router;
