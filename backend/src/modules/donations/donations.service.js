import prisma from '../../config/prisma.js';

// Allowed values from Prisma Schema
const DONATION_TYPES = ['money', 'clothes', 'items'];

const DONATION_STATUSES = [
  'pending',
  'approved',
  'collected',
  'completed',
  'rejected'
];

// Validate IDs
const parseId = (id, fieldName = 'id') => {
  const parsedId = Number(id);

  if (!Number.isInteger(parsedId) || parsedId <= 0) {
    throw new Error(`Invalid ${fieldName}`);
  }

  return parsedId;
};

// Validate positive number
const parsePositiveNumber = (value, fieldName) => {
  const parsedValue = Number(value);

  if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
    throw new Error(`${fieldName} must be a positive number`);
  }

  return parsedValue;
};

// Validate positive integer
const parsePositiveInteger = (value, fieldName) => {
  const parsedValue = Number(value);

  if (!Number.isInteger(parsedValue) || parsedValue <= 0) {
    throw new Error(`${fieldName} must be a positive integer`);
  }

  return parsedValue;
};

// Get all donations
export const getAllDonations = async (filters = {}) => {
  const where = {};

  if (filters.status) {
    if (!DONATION_STATUSES.includes(filters.status)) {
      throw new Error('Invalid donation status');
    }

    where.status = filters.status;
  }

  if (filters.type) {
    if (!DONATION_TYPES.includes(filters.type)) {
      throw new Error('Invalid donation type');
    }

    where.donationType = filters.type;
  }

  if (filters.campaignId !== undefined) {
    where.campaignId = parseId(filters.campaignId, 'campaignId');
  }

  if (filters.userId !== undefined) {
    where.userId = parseId(filters.userId, 'userId');
  }

  return prisma.donation.findMany({
    where,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          region: true,
          role: true,
          isActive: true
        }
      },
      campaign: true
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
};

// Create a new donation
export const createNewDonation = async (donationData) => {
  const {
    userId,
    campaignId,
    donationType,
    amount,
    paymentMethod,
    itemCategory,
    quantity,
    pickupAddress,
    notes
  } = donationData;

  if (!DONATION_TYPES.includes(donationType)) {
    throw new Error('Invalid donation type');
  }

  const data = {
    userId: parseId(userId, 'userId'),
    donationType,
    amount: null,
    paymentMethod: paymentMethod ?? null,
    paymentStatus: 'pending',
    itemCategory: itemCategory ?? null,
    quantity: null,
    pickupAddress: pickupAddress ?? null,
    notes: notes ?? null,
    status: 'pending'
  };

  if (donationType === 'money') {
    data.amount = parsePositiveNumber(amount, 'Amount');
  }

  if (donationType === 'clothes' || donationType === 'items') {
    if (!itemCategory || !itemCategory.trim()) {
      throw new Error('Item category is required');
    }

    data.quantity = parsePositiveInteger(quantity, 'Quantity');
  }

  if (campaignId !== undefined && campaignId !== null) {
    const parsedCampaignId = parseId(campaignId, 'campaignId');

    // Check if campaign exists
    const campaign = await prisma.campaign.findUnique({
      where: { id: parsedCampaignId }
    });

    if (!campaign) {
      throw new Error('Campaign not found');
    }

    // Only active campaigns can receive donations
    if (campaign.status !== 'active') {
      throw new Error('Campaign is not active');
    }

    data.campaignId = parsedCampaignId;
  }
  return prisma.donation.create({
    data,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          region: true,
          role: true,
          isActive: true
        }
      },
      campaign: true
    }
  });
};

// Find donation by ID
export const findDonationById = async (id) => {
  const donationId = parseId(id);

  return prisma.donation.findUnique({
    where: {
      id: donationId
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          region: true,
          role: true,
          isActive: true
        }
      },
      campaign: true
    }
  });
};

// Update donation status
export const updateStatus = async (id, status) => {
  const donationId = parseId(id);

  if (!DONATION_STATUSES.includes(status)) {
    throw new Error('Invalid donation status');
  }

  const existing = await prisma.donation.findUnique({
    where: {
      id: donationId
    },
    select: {
      status: true,
      donationType: true,
      amount: true,
      campaignId: true
    }
  });

  const donation = await prisma.donation.update({
    where: {
      id: donationId
    },
    data: {
      status,
      ...(status === 'approved' ? { paymentStatus: 'verified' } : {})
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          region: true,
          role: true,
          isActive: true
        }
      },
      campaign: true
    }
  });

  // A money donation only counts towards its campaign once it is approved.
  if (
    status === 'approved' &&
    existing &&
    existing.status !== 'approved' &&
    existing.donationType === 'money' &&
    existing.campaignId &&
    existing.amount
  ) {
    await prisma.campaign.update({
      where: {
        id: existing.campaignId
      },
      data: {
        raisedAmount: {
          increment: existing.amount
        }
      }
    });
  }

  return donation;
};

// Export all service functions
export default {
  getAllDonations,
  createNewDonation,
  findDonationById,
  updateStatus
};