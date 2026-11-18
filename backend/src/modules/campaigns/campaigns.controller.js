import * as campaignsService from './campaigns.service.js';

// Auth helpers
const requireUser = (req) => {
  if (!req.user) {
    const error = new Error('Authentication required');
    error.statusCode = 401;
    throw error;
  }
  return req.user;
};

const requireAdmin = (req) => {
  const user = requireUser(req);
  if (user.role !== 'admin') {
    const error = new Error('Access denied');
    error.statusCode = 403;
    throw error;
  }
  return user;
};

// Build actor object from req.user
const getActor = (req) => {
  if (!req.user) return null;
  return {
    id: req.user.id,
    role: req.user.role
  };
};

// Error handler
const handleError = (error, res, next) => {
  // Validation errors
  if (error.statusCode === 400 && error.errors) {
    return res.status(400).json({
      success: false,
      message: error.message || 'Validation failed',
      errors: error.errors
    });
  }

  // Known HTTP errors
  if (error.statusCode) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message
    });
  }

  // Prisma errors
  if (error.code === 'P2025') {
    return res.status(404).json({
      success: false,
      message: 'Campaign not found'
    });
  }

  if (error.code === 'P2002') {
    return res.status(409).json({
      success: false,
      message: 'Duplicate entry'
    });
  }

  // Unknown errors
  next(error);
};

// Get all campaigns
export const getCampaigns = async (req, res, next) => {
  try {
    const actor = getActor(req);
    const result = await campaignsService.getAllCampaigns(req.query, actor);

    res.status(200).json({
      success: true,
      message: 'Campaigns retrieved successfully',
      data: result.data,
      meta: result.meta
    });

  } catch (error) {
    handleError(error, res, next);
  }
};

// Get campaign statistics (admin)
export const getCampaignStats = async (req, res, next) => {
  try {
    const actor = getActor(req);
    const stats = await campaignsService.getCampaignStatistics(actor);

    res.status(200).json({
      success: true,
      message: 'Campaign statistics retrieved successfully',
      data: stats
    });

  } catch (error) {
    handleError(error, res, next);
  }
};

// Get campaign by ID
export const getCampaignById = async (req, res, next) => {
  try {
    const actor = getActor(req);
    const campaign = await campaignsService.getCampaignById(req.params.id, actor);

    res.status(200).json({
      success: true,
      message: 'Campaign retrieved successfully',
      data: campaign
    });

  } catch (error) {
    handleError(error, res, next);
  }
};

// Get my campaigns
export const getMyCampaigns = async (req, res, next) => {
  try {
    const actor = getActor(req);
    const campaigns = await campaignsService.getMyCampaigns(actor);

    res.status(200).json({
      success: true,
      message: 'Your campaigns retrieved successfully',
      data: campaigns
    });

  } catch (error) {
    handleError(error, res, next);
  }
};

// Create campaign
export const createCampaign = async (req, res, next) => {
  try {
    const actor = getActor(req);
    const campaign = await campaignsService.createCampaign(req.body, actor);

    res.status(201).json({
      success: true,
      message: 'Campaign created successfully',
      data: campaign
    });

  } catch (error) {
    handleError(error, res, next);
  }
};

// Update campaign
export const updateCampaign = async (req, res, next) => {
  try {
    const actor = getActor(req);
    const campaign = await campaignsService.updateCampaign(req.params.id, req.body, actor);

    res.status(200).json({
      success: true,
      message: 'Campaign updated successfully',
      data: campaign
    });

  } catch (error) {
    handleError(error, res, next);
  }
};

// Change campaign status
export const changeCampaignStatus = async (req, res, next) => {
  try {
    const { action, reason } = req.body;

    if (!action) {
      return res.status(400).json({
        success: false,
        message: 'Action is required'
      });
    }

    const actor = getActor(req);
    const campaign = await campaignsService.changeCampaignStatus(
      req.params.id,
      action,
      reason,
      actor
    );

    res.status(200).json({
      success: true,
      message: `Campaign ${action} successful`,
      data: campaign
    });

  } catch (error) {
    handleError(error, res, next);
  }
};

// Delete campaign
export const deleteCampaign = async (req, res, next) => {
  try {
    const actor = getActor(req);
    await campaignsService.deleteCampaign(req.params.id, actor);

    res.status(200).json({
      success: true,
      message: 'Campaign deleted successfully'
    });

  } catch (error) {
    handleError(error, res, next);
  }
};

export default {
  getCampaigns,
  getCampaignStats,
  getCampaignById,
  getMyCampaigns,
  createCampaign,
  updateCampaign,
  changeCampaignStatus,
  deleteCampaign
};