import express from 'express';
import campaignsController from './campaigns.controller.js';
import { authenticate, authorize } from '../../middlewares/auth.middleware.js';
import upload from '../../middlewares/upload.middleware.js';

const router = express.Router();

router.use(authenticate);
// Upload campaign image
router.post('/upload-image', upload.single('image'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: 'Please select an image.'
        });
    }

    res.status(201).json({
        success: true,
        message: 'Image uploaded successfully.',
        data: {
            imageUrl: `/uploads/${req.file.filename}`
        }
    });
});

router.get('/', campaignsController.getCampaigns);
router.get('/stats', authorize('admin'), campaignsController.getCampaignStats);
router.get('/mine', campaignsController.getMyCampaigns);
router.get('/:id', campaignsController.getCampaignById);
router.post('/', campaignsController.createCampaign);
router.put('/:id', authorize('admin'), campaignsController.updateCampaign);
router.patch('/:id/status', authorize('admin'), campaignsController.changeCampaignStatus);
router.delete('/:id', authorize('admin'), campaignsController.deleteCampaign);

export default router;
