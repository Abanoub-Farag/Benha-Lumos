import prisma from '../../config/prisma.js';

// Get all campaigns
export const getAllCampaigns = async () => {
  return prisma.campaign.findMany({
    orderBy: {
      id: 'desc'
    }
  });
};

export default {
  getAllCampaigns
};