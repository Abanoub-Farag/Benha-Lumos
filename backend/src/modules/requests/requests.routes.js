import express from 'express';
import requestsController from './requests.controller.js';
import { authenticate, authorize } from '../../middlewares/auth.middleware.js';
import validate from '../../middlewares/validate.middleware.js';
import {
  createRequestSchema,
  updateRequestSchema,
  updateRequestStatusSchema,
  getRequestByIdSchema,
  deleteRequestSchema,
  createOfferSchema,
  updateOfferStatusSchema
} from '../../schemas/requests.schema.js';

const router = express.Router();

// GET /mine: Current user's requests (must be declared before /:id)
router.get('/mine', authenticate, requestsController.getMyRequests);

// PATCH /offers/:offerId: Accept or decline an offer (declared before /:id)
router.patch('/offers/:offerId', authenticate, validate(updateOfferStatusSchema), requestsController.updateOfferStatus);

// GET /: Browse requests
router.get('/', authenticate, requestsController.getRequests);

// POST /: Create request
router.post('/', authenticate, validate(createRequestSchema), requestsController.createRequest);

// GET /:id: Get request by ID
router.get('/:id', authenticate, validate(getRequestByIdSchema), requestsController.getRequestById);

// PUT /:id: Update request (owner or admin only)
router.put('/:id', authenticate, validate(updateRequestSchema), requestsController.updateRequest);

// DELETE /:id: Delete request (owner or admin only, pending only)
router.delete('/:id', authenticate, validate(deleteRequestSchema), requestsController.deleteRequest);

// PATCH /:id/status: Update status (admin only)
router.patch('/:id/status', authenticate, authorize('admin'), validate(updateRequestStatusSchema), requestsController.updateRequestStatus);

// POST /:id/offers: Create an offer
router.post('/:id/offers', authenticate, validate(createOfferSchema), requestsController.createOffer);

export default router;
