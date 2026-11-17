import * as campaignsService from './campaigns.service.js';

// Get all campaigns
export const getCampaigns = async (req, res, next) => {
  try {
    const campaigns = await campaignsService.getAllCampaigns();

    res.status(200).json({
      success: true,
      message: 'Campaigns retrieved successfully',
      data: campaigns
    });

  } catch (error) {
    next(error);
  }
};

export default {
  getCampaigns
};