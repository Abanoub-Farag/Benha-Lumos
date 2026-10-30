import express from 'express';
import requestsController from './requests.controller.js';

const router = express.Router();

router.get('/', requestsController.getRequests);
router.post('/', requestsController.createRequest);
router.get('/:id', requestsController.getRequestById);
router.put('/:id', requestsController.updateRequest);
router.delete('/:id', requestsController.deleteRequest);
router.patch('/:id/status', requestsController.updateRequestStatus);

export default router;
