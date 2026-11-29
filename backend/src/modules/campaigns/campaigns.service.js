import prisma from '../../config/prisma.js';
import { z } from 'zod';

// Status mappings
const STATUS_MAP = {
  'draft': 'Draft',
  'pending_review': 'Pending',
  'active': 'Published',
  'completed': 'Archived',
  'rejected': 'Rejected'
};

const REVERSE_STATUS_MAP = {
  'Draft': 'draft',
  'Pending': 'pending_review',
  'Published': 'active',
  'Archived': 'completed',
  'Rejected': 'rejected'
};

// Allowed transitions
const TRANSITIONS = {
  submit: { from: ['draft', 'rejected'], to: 'pending_review' },
  approve: { from: ['pending_review'], to: 'active' },
  reject: { from: ['pending_review'], to: 'rejected' },
  publish: { from: ['draft'], to: 'active' },
  unpublish: { from: ['active'], to: 'draft' },
  archive: { from: ['active', 'rejected'], to: 'completed' },
  restore: { from: ['completed'], to: 'draft' }
};

// Helper: create error with statusCode
const httpError = (statusCode, message, extra = {}) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  Object.assign(error, extra);
  return error;
};

// Helper: validate ID
const parseId = (id, fieldName = 'campaign id') => {
  const parsedId = Number(id);
  if (!Number.isInteger(parsedId) || parsedId <= 0) {
    throw httpError(400, `Invalid ${fieldName}`);
  }
  return parsedId;
};

// Helper: normalize status (accept both UI and DB forms)
const normalizeStatus = (status) => {
  if (!status) return null;
  return REVERSE_STATUS_MAP[status] || status;
};

// Validation schemas
const createCampaignSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(100, 'Title must not exceed 100 characters'),
  category: z.string().trim().max(100).optional(),
  summary: z.string().trim().max(150).optional(),
  imageUrl: z.string().trim().max(500).optional(),
  region: z.string().trim().min(1, 'Region is required').max(100, 'Region must not exceed 100 characters'),
  description: z.string().trim().min(30, 'Description must be at least 30 characters').max(2000, 'Description must not exceed 2000 characters'),
  goalAmount: z.union([z.number(), z.string()]).pipe(z.coerce.number().min(100, 'Goal amount must be at least 100').finite()),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be in YYYY-MM-DD format'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'End date must be in YYYY-MM-DD format'),
  currency: z.string().optional(),
  status: z.enum(['draft', 'pending_review']).optional()
});

const updateCampaignSchema = z.object({
  title: z.string().trim().min(5).max(100).optional(),
  category: z.string().trim().max(100).optional(),
  summary: z.string().trim().max(150).optional(),
  imageUrl: z.string().trim().max(500).optional(),
  region: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().min(30).max(2000).optional(),
  goalAmount: z.union([z.number(), z.string()]).pipe(z.coerce.number().min(100).finite()).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  currency: z.string().optional()
});

const rejectReasonSchema = z.string().trim().min(5, 'Rejection reason must be at least 5 characters').max(500, 'Rejection reason must not exceed 500 characters');

// Validate create/update payload
const validateCampaignData = (data, isUpdate = false) => {
  const schema = isUpdate ? updateCampaignSchema : createCampaignSchema;
  const result = schema.safeParse(data);

  if (!result.success) {
    const issues = result.error.issues.map(issue => ({
      field: issue.path.join('.'),
      message: issue.message
    }));
    throw httpError(400, 'Validation failed', { errors: issues });
  }

  const validated = result.data;

  // Currency check
  if (validated.currency && validated.currency !== 'EGP') {
    throw httpError(400, 'Only EGP currency is supported');
  }

  // Date validation
  if (validated.startDate || validated.endDate) {
    const today = new Date().toISOString().split('T')[0];

    if (validated.startDate && validated.startDate < today) {
      throw httpError(400, 'Start date cannot be in the past');
    }

    if (validated.startDate && validated.endDate && validated.endDate <= validated.startDate) {
      throw httpError(400, 'End date must be after start date');
    }
  }

  // Ensure max 2 decimals on goalAmount
  if (validated.goalAmount !== undefined) {
    validated.goalAmount = Math.round(validated.goalAmount * 100) / 100;
  }

  return validated;
};

// DTO: convert campaign to response object
const toCampaignDto = (campaign, options = {}) => {
  const { isAdmin = false } = options;

  const goalAmount = Number(campaign.goalAmount || 0);
  const raisedAmount = Number(campaign.raisedAmount || 0);
  const percentFunded = goalAmount > 0 ? Math.round((raisedAmount / goalAmount) * 100) : 0;

  const code = `CMP-${String(campaign.id).padStart(4, '0')}`;
  const displayStatus = STATUS_MAP[campaign.status] || campaign.status;

  let daysLeft = null;
  if (campaign.endDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const end = new Date(campaign.endDate);
    end.setHours(0, 0, 0, 0);
    const diff = Math.floor((end - today) / (1000 * 60 * 60 * 24));
    daysLeft = diff >= 0 ? diff : null;
  }

  const dto = {
    id: campaign.id,
    code,
    title: campaign.title,
    category: campaign.category,
    summary: campaign.summary,
    imageUrl: campaign.imageUrl,
    description: campaign.description,
    region: campaign.region,
    goalAmount,
    raisedAmount,
    percentFunded,
    status: campaign.status,
    displayStatus,
    startDate: campaign.startDate ? campaign.startDate.toISOString().split('T')[0] : null,
    endDate: campaign.endDate ? campaign.endDate.toISOString().split('T')[0] : null,
    daysLeft,
    createdBy: campaign.createdBy,
    createdAt: campaign.createdAt.toISOString(),
    updatedAt: campaign.updatedAt.toISOString()
  };

  if (campaign.creator && isAdmin) {
    dto.creator = {
      id: campaign.creator.id,
      name: campaign.creator.name,
      email: campaign.creator.email
    };
  }

  if (campaign._count?.donations !== undefined) {
    dto.donationsCount = campaign._count.donations;
  }

  return dto;
};

// Get all campaigns with filters
export const getAllCampaigns = async (filters = {}, actor = null) => {
  const {
    status,
    region,
    q,
    page = 1,
    limit = 50,
    sort = 'newest'
  } = filters;

  const isAdmin = actor?.role === 'admin';

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 50));
  const skip = (pageNum - 1) * limitNum;

  const where = {};

  // Non-admin: only active campaigns
  if (!isAdmin) {
    where.status = 'active';
  } else {
    // Admin: filter by status if provided
    if (status && status !== 'all') {
      const normalized = normalizeStatus(status);
      if (normalized) {
        where.status = normalized;
      }
    }
  }

  // Region filter
  if (region) {
    where.region = { contains: region, mode: 'insensitive' };
  }

  // Search query
  if (q && q.trim()) {
    const searchTerm = q.trim();
    const orConditions = [
      { title: { contains: searchTerm, mode: 'insensitive' } }
    ];

    // Admin: also search by code and creator
    if (isAdmin) {
      // Search by code (CMP-0001 format)
      const codeMatch = searchTerm.match(/CMP-?(\d+)/i);
      if (codeMatch) {
        const id = parseInt(codeMatch[1], 10);
        if (id > 0) {
          orConditions.push({ id });
        }
      }

      // Search by creator name or email
      orConditions.push(
        { creator: { name: { contains: searchTerm, mode: 'insensitive' } } },
        { creator: { email: { contains: searchTerm, mode: 'insensitive' } } }
      );
    }

    where.OR = orConditions;
  }

  // Order
  let orderBy = { id: 'asc' }; // Default for public (preserve existing contract)
  if (isAdmin) {
    orderBy = sort === 'newest' ? { createdAt: 'desc' } : { id: 'asc' };
  }

  const include = isAdmin ? {
    creator: {
      select: { id: true, name: true, email: true }
    }
  } : {};

  const [campaigns, total] = await Promise.all([
    prisma.campaign.findMany({
      where,
      include,
      orderBy,
      skip,
      take: limitNum
    }),
    prisma.campaign.count({ where })
  ]);

  const data = campaigns.map(c => toCampaignDto(c, { isAdmin }));

  return {
    data,
    meta: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum)
    }
  };
};

// Get campaign statistics (admin only)
export const getCampaignStatistics = async (actor) => {
  if (!actor || actor.role !== 'admin') {
    throw httpError(403, 'Access denied');
  }

  const now = new Date();
  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

  const [
    total,
    draft,
    pending,
    published,
    rejected,
    archived,
    createdThisMonth,
    createdLastMonth
  ] = await Promise.all([
    prisma.campaign.count(),
    prisma.campaign.count({ where: { status: 'draft' } }),
    prisma.campaign.count({ where: { status: 'pending_review' } }),
    prisma.campaign.count({ where: { status: 'active' } }),
    prisma.campaign.count({ where: { status: 'rejected' } }),
    prisma.campaign.count({ where: { status: 'completed' } }),
    prisma.campaign.count({ where: { createdAt: { gte: startOfThisMonth } } }),
    prisma.campaign.count({
      where: {
        createdAt: {
          gte: startOfLastMonth,
          lte: endOfLastMonth
        }
      }
    })
  ]);

  return {
    total,
    draft,
    pending,
    published,
    rejected,
    archived,
    createdThisMonth,
    createdLastMonth
  };
};

// Get campaign by ID
export const getCampaignById = async (id, actor = null) => {
  const campaignId = parseId(id);

  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: {
      creator: {
        select: { id: true, name: true, email: true }
      },
      _count: {
        select: {
          donations: {
            where: {
              donationType: 'money'
            }
          }
        }
      }
    }
  });

  if (!campaign) {
    throw httpError(404, 'Campaign not found');
  }

  const isAdmin = actor?.role === 'admin';
  const isOwner = actor?.id === campaign.createdBy;

  // Non-admin non-owner can only see active campaigns
  if (!isAdmin && !isOwner && campaign.status !== 'active') {
    throw httpError(404, 'Campaign not found');
  }

  return toCampaignDto(campaign, { isAdmin });
};

// Get user's campaigns
export const getMyCampaigns = async (actor) => {
  if (!actor) {
    throw httpError(401, 'Authentication required');
  }

  const campaigns = await prisma.campaign.findMany({
    where: { createdBy: actor.id },
    orderBy: { createdAt: 'desc' }
  });

  return campaigns.map(c => toCampaignDto(c, { isAdmin: false }));
};

// Create campaign
export const createCampaign = async (data, actor) => {
  if (!actor) {
    throw httpError(401, 'Authentication required');
  }

  // Validate
  const validated = validateCampaignData(data, false);

  // Non-admin cannot create as active
  let status = validated.status || 'pending_review';
  if (status === 'active' && actor.role !== 'admin') {
    status = 'pending_review';
  }

  // Only allow draft or pending_review on create
  if (!['draft', 'pending_review'].includes(status)) {
    status = 'pending_review';
  }

  const campaign = await prisma.campaign.create({
    data: {
      title: validated.title,
      category: validated.category,
      summary: validated.summary,
      imageUrl: validated.imageUrl,
      region: validated.region,
      description: validated.description,
      goalAmount: validated.goalAmount,
      startDate: new Date(validated.startDate),
      endDate: new Date(validated.endDate),
      status,
      createdBy: actor.id
    },
    include: {
      creator: {
        select: { id: true, name: true, email: true }
      }
    }
  });

  return toCampaignDto(campaign, { isAdmin: actor.role === 'admin' });
};

// Update campaign
export const updateCampaign = async (id, data, actor) => {
  if (!actor) {
    throw httpError(401, 'Authentication required');
  }

  const campaignId = parseId(id);

  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId }
  });

  if (!campaign) {
    throw httpError(404, 'Campaign not found');
  }


  const isAdmin = actor.role === 'admin';
  const isOwner = actor.id === campaign.createdBy;

  // Authorization
  if (!isAdmin && !isOwner) {
    throw httpError(403, 'Access denied');
  }

  // Owner can only edit draft or rejected
  if (!isAdmin && !['draft', 'rejected'].includes(campaign.status)) {
    throw httpError(403, 'You can only edit campaigns in draft or rejected status');
  }

  // Validate
  const validated = validateCampaignData(data, true);

  // If active, cannot set goal below raised
  if (campaign.status === 'active' && validated.goalAmount !== undefined) {
    const currentRaised = Number(campaign.raisedAmount || 0);
    if (validated.goalAmount < currentRaised) {
      throw httpError(400, 'Goal amount cannot be set below the amount already raised');
    }
  }

  // Build update data
  const updateData = {};
  if (validated.title !== undefined) updateData.title = validated.title;
  if (validated.region !== undefined) updateData.region = validated.region;
  if (validated.description !== undefined) updateData.description = validated.description;
  if (validated.goalAmount !== undefined) updateData.goalAmount = validated.goalAmount;
  if (validated.startDate !== undefined) updateData.startDate = new Date(validated.startDate);
  if (validated.endDate !== undefined) updateData.endDate = new Date(validated.endDate);
  if (validated.category !== undefined) updateData.category = validated.category;
  if (validated.summary !== undefined) updateData.summary = validated.summary;
  if (validated.imageUrl !== undefined) updateData.imageUrl = validated.imageUrl;

  const updated = await prisma.campaign.update({
    where: { id: campaignId },
    data: updateData,
    include: {
      creator: {
        select: { id: true, name: true, email: true }
      }
    }
  });

  return toCampaignDto(updated, { isAdmin });
};

// Change campaign status (single action endpoint)
export const changeCampaignStatus = async (id, action, reason, actor) => {
  if (!actor) {
    throw httpError(401, 'Authentication required');
  }

  const campaignId = parseId(id);

  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: {
      creator: {
        select: { id: true, name: true, email: true }
      }
    }
  });

  if (!campaign) {
    throw httpError(404, 'Campaign not found');
  }

  const isAdmin = actor.role === 'admin';
  const isOwner = actor.id === campaign.createdBy;

  // Check if action is allowed
  const transition = TRANSITIONS[action];
  if (!transition) {
    throw httpError(400, 'Invalid action');
  }

  // Authorization: submit is owner/admin, others are admin only
  if (action === 'submit') {
    if (!isOwner && !isAdmin) {
      throw httpError(403, 'Access denied');
    }
  } else {
    if (!isAdmin) {
      throw httpError(403, 'Access denied');
    }
  }

  // Validate transition
  if (!transition.from.includes(campaign.status)) {
    throw httpError(409, `Cannot ${action} campaign with status ${STATUS_MAP[campaign.status] || campaign.status}`);
  }

  // Reject requires reason
  if (action === 'reject') {
    if (!reason || !reason.trim()) {
      throw httpError(400, 'Rejection reason is required');
    }
    const reasonResult = rejectReasonSchema.safeParse(reason);
    if (!reasonResult.success) {
      throw httpError(400, reasonResult.error.issues[0].message);
    }
  }

  // Perform transition in transaction (with notification)
  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.campaign.update({
      where: { id: campaignId },
      data: { status: transition.to },
      include: {
        creator: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    // Send notification to owner (if applicable and owner exists)
    if (result.createdBy && ['approve', 'reject', 'publish'].includes(action)) {
      try {
        let notifTitle = '';
        let notifMessage = '';

        if (action === 'approve') {
          notifTitle = 'Campaign Approved';
          notifMessage = `Your campaign "${result.title}" has been approved and is now published.`;
        } else if (action === 'reject') {
          notifTitle = 'Campaign Rejected';
          notifMessage = `Your campaign "${result.title}" has been rejected. Reason: ${reason}`;
        } else if (action === 'publish') {
          notifTitle = 'Campaign Published';
          notifMessage = `Your campaign "${result.title}" has been published.`;
        }

        await tx.notification.create({
          data: {
            userId: result.createdBy,
            title: notifTitle,
            message: notifMessage,
            type: 'system'
          }
        });
      } catch (notifError) {
        // Notification failure should not fail the main action
        console.error('Failed to create notification:', notifError);
      }
    }

    return result;
  });

  return toCampaignDto(updated, { isAdmin });
};

// Delete campaign
export const deleteCampaign = async (id, actor) => {
  if (!actor) {
    throw httpError(401, 'Authentication required');
  }

  const campaignId = parseId(id);

  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: {
      _count: {
        select: { donations: true }
      }
    }
  });

  if (!campaign) {
    throw httpError(404, 'Campaign not found');
  }

  const isAdmin = actor.role === 'admin';
  const isOwner = actor.id === campaign.createdBy;

  if (!isAdmin && !isOwner) {
    throw httpError(403, 'Access denied');
  }

  // Only draft campaigns with zero donations
  if (campaign.status !== 'draft') {
    throw httpError(409, 'Only draft campaigns can be deleted. Please archive completed campaigns instead.');
  }

  if (campaign._count.donations > 0) {
    throw httpError(409, 'Cannot delete campaign with donations. Please archive it instead.');
  }

  await prisma.campaign.delete({
    where: { id: campaignId }
  });

  return { id: campaignId };
};

// Recalculate raised amount (for donations module to call)
export const recalculateRaisedAmount = async (campaignId) => {
  const id = parseId(campaignId);

  const result = await prisma.$transaction(async (tx) => {
    // Sum verified money donations
    const aggregate = await tx.donation.aggregate({
      where: {
        campaignId: id,
        donationType: 'money',
        paymentStatus: 'verified',
        status: {
          in: ['approved', 'collected', 'completed']
        }
      },
      _sum: {
        amount: true
      }
    });

    const newRaised = aggregate._sum.amount || 0;
    const updated = await tx.campaign.update({
      where: { id },
      data: { raisedAmount: newRaised }
    });

    // Note: if newRaised reaches goalAmount, we leave status unchanged.
    // Campaign completion is an admin decision via the archive action.

    return updated;
  });

  return toCampaignDto(result, { isAdmin: false });
};

export default {
  getAllCampaigns,
  getCampaignStatistics,
  getCampaignById,
  getMyCampaigns,
  createCampaign,
  updateCampaign,
  changeCampaignStatus,
  deleteCampaign,
  recalculateRaisedAmount
};