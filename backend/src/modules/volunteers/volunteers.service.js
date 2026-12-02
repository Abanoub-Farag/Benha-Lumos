import prisma from '../../config/prisma.js';
import { z } from 'zod';
import * as notificationsService from '../notifications/notifications.service.js';

// Helpers
const httpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const sendNotificationSafely = async (callback) => {
  try {
    await callback();
  } catch (error) {
    console.error('Failed to send notification:', error);
  }
};

const parseId = (value, fieldName = 'id') => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw httpError(400, `Invalid ${fieldName}`);
  return id;
};

const normalizeOpportunityType = (value) => {
  if (!value) return value;
  const map = {
    'on-site': 'on_site',
    onsite: 'on_site',
    on_site: 'on_site',
    remote: 'remote',
    hybrid: 'hybrid',
  };
  return map[value.toLowerCase()] ?? value.toLowerCase();
};

// Validation
const VALID_OPP_TYPES = ['remote', 'on_site', 'hybrid'];
const VALID_OPP_STATUSES = ['open', 'closed', 'paused'];

const createOpportunitySchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(255, 'Title must not exceed 255 characters'),
  category: z.string().trim().min(1, 'Category is required').max(100, 'Category must not exceed 100 characters'),
  opportunityType: z.string().min(1, 'opportunityType is required')
    .transform(normalizeOpportunityType)
    .refine((v) => VALID_OPP_TYPES.includes(v), {
      message: 'opportunityType must be remote, on_site, or hybrid',
    }),
  location: z.string().trim().max(255).optional().nullable(),
  description: z.string().trim().min(10, 'Description must be at least 10 characters'),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'startDate must be YYYY-MM-DD'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'endDate must be YYYY-MM-DD').optional().nullable(),
  spotsTotal: z.union([z.number(), z.string()])
    .pipe(z.coerce.number().int().min(1, 'spotsTotal must be at least 1'))
    .optional().default(10),
  status: z.enum(['open', 'closed', 'paused']).optional().default('open'),
});

const applySchema = z.object({
  phone: z.string().trim().max(20).optional().nullable(),
  notes: z.string().trim().optional().nullable(),
});

// DTOs
const toOpportunityDto = (opp) => {
  const spotsLeft = opp.spotsTotal - opp.spotsTaken;

  return {
    id: opp.id,
    title: opp.title,
    category: opp.category,
    opportunityType: opp.opportunityType,
    location: opp.location ?? null,
    description: opp.description,
    startDate: opp.startDate ? new Date(opp.startDate).toISOString().split('T')[0] : null,
    endDate: opp.endDate ? new Date(opp.endDate).toISOString().split('T')[0] : null,
    spotsTotal: opp.spotsTotal,
    spotsTaken: opp.spotsTaken,
    spotsLeft,
    isFull: spotsLeft <= 0,
    status: opp.status,
    createdBy: opp.createdBy ?? null,
    ...(opp.creator ? { organizer: { id: opp.creator.id, name: opp.creator.name } } : {}),
    ...(opp._count !== undefined ? { applicationsCount: opp._count.applications } : {}),
    createdAt: opp.createdAt.toISOString(),
    updatedAt: opp.updatedAt.toISOString(),
  };
};

const toApplicationDto = (app) => ({
  id: app.id,
  opportunityId: app.opportunityId,
  userId: app.userId,
  phone: app.phone ?? null,
  notes: app.notes ?? null,
  status: app.status,
  appliedAt: app.appliedAt.toISOString(),
  updatedAt: app.updatedAt.toISOString(),
  ...(app.opportunity ? { opportunity: toOpportunityDto(app.opportunity) } : {}),
  ...(app.user ? { applicant: { id: app.user.id, name: app.user.name, email: app.user.email } } : {}),
});

// Opportunities
export const getAllOpportunities = async (filters, actor = null) => {
  const { category, location, status, opportunityType, q, page = 1, limit = 20 } = filters || {};
  const isAdmin = actor?.role === 'admin';
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;
  const where = {};

  if (!isAdmin) {
    where.status = 'open';
  } else if (status && status !== 'all') {
    if (!VALID_OPP_STATUSES.includes(status)) throw httpError(400, 'Invalid status filter');
    where.status = status;
  }

  if (category) where.category = { contains: category, mode: 'insensitive' };
  if (location) where.location = { contains: location, mode: 'insensitive' };

  if (opportunityType) {
    const normalized = normalizeOpportunityType(opportunityType);
    if (!VALID_OPP_TYPES.includes(normalized)) throw httpError(400, 'Invalid opportunityType filter');
    where.opportunityType = normalized;
  }

  if (q && q.trim()) where.title = { contains: q.trim(), mode: 'insensitive' };

  const [opportunities, total] = await Promise.all([
    prisma.volunteerOpportunity.findMany({
      where,
      include: { _count: { select: { applications: true } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limitNum,
    }),
    prisma.volunteerOpportunity.count({ where }),
  ]);

  return {
    data: opportunities.map(toOpportunityDto),
    meta: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
  };
};

export const createNewOpportunity = async (opportunityData, actor) => {
  if (!actor) throw httpError(401, 'Authentication required');
  if (actor.role !== 'admin') throw httpError(403, 'Access denied');

  const result = createOpportunitySchema.safeParse(opportunityData);
  if (!result.success) {
    const issues = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    const err = httpError(400, 'Validation failed');
    err.errors = issues;
    throw err;
  }

  const data = result.data;
  const today = new Date().toISOString().split('T')[0];

  if (data.startDate < today) throw httpError(400, 'startDate cannot be in the past');
  if (data.endDate && data.endDate <= data.startDate) throw httpError(400, 'endDate must be after startDate');

  const opportunity = await prisma.volunteerOpportunity.create({
    data: {
      title: data.title,
      category: data.category,
      opportunityType: data.opportunityType,
      location: data.location ?? null,
      description: data.description,
      startDate: new Date(data.startDate),
      endDate: data.endDate ? new Date(data.endDate) : null,
      spotsTotal: data.spotsTotal,
      status: data.status,
      createdBy: actor.id,
    },
    include: {
      creator: { select: { id: true, name: true } },
      _count: { select: { applications: true } },
    },
  });

  return toOpportunityDto(opportunity);
};

export const changeOpportunityStatus = async (id, status, actor) => {
  if (!actor) throw httpError(401, 'Authentication required');
  if (actor.role !== 'admin') throw httpError(403, 'Access denied');

  const opportunityId = parseId(id, 'opportunity id');
  if (!VALID_OPP_STATUSES.includes(status)) throw httpError(400, 'Status must be open, closed, or paused');

  const opportunity = await prisma.volunteerOpportunity.update({
    where: { id: opportunityId },
    data: { status },
    include: {
      creator: { select: { id: true, name: true } },
      _count: { select: { applications: true } },
    },
  });

  return toOpportunityDto(opportunity);
};

export const findOpportunityById = async (id, actor = null) => {
  const opportunityId = parseId(id, 'opportunity id');
  const isAdmin = actor?.role === 'admin';

  const opportunity = await prisma.volunteerOpportunity.findUnique({
    where: { id: opportunityId },
    include: {
      creator: { select: { id: true, name: true } },
      _count: { select: { applications: true } },
    },
  });

  if (!opportunity || (!isAdmin && opportunity.status !== 'open')) {
    throw httpError(404, 'Opportunity not found');
  }

  return toOpportunityDto(opportunity);
};

// Applications
export const submitApplication = async (opportunityId, userId, applicationData) => {
  const oppId = parseId(opportunityId, 'opportunity id');
  const opportunity = await prisma.volunteerOpportunity.findUnique({ where: { id: oppId } });

  if (!opportunity) throw httpError(404, 'Opportunity not found');
  if (opportunity.status !== 'open') throw httpError(400, 'Opportunity is not open for applications');
  if (opportunity.spotsTaken >= opportunity.spotsTotal) throw httpError(400, 'Opportunity is full');

  const result = applySchema.safeParse(applicationData);
  if (!result.success) {
    const issues = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    const err = httpError(400, 'Validation failed');
    err.errors = issues;
    throw err;
  }

  const data = result.data;

  const application = await prisma.volunteerApplication.create({
    data: {
      opportunityId: oppId,
      userId,
      phone: data.phone ?? null,
      notes: data.notes ?? null,
      status: 'pending',
    },
    include: {
      user: { select: { id: true, name: true } },
      opportunity: {
        include: {
          creator: { select: { id: true, name: true } },
          _count: { select: { applications: true } },
        },
      },
    },
  });

  await sendNotificationSafely(() =>
    notificationsService.notifyAdmins({
      title: 'New Volunteer Application',
      message: `${application.user?.name || 'A user'} has applied for "${application.opportunity.title}".`,
      type: 'volunteer',
    })
  );

  return toApplicationDto(application);
};

export const getUserApplications = async (userId) => {
  const applications = await prisma.volunteerApplication.findMany({
    where: { userId },
    include: {
      opportunity: {
        include: {
          creator: { select: { id: true, name: true } },
          _count: { select: { applications: true } },
        },
      },
    },
    orderBy: { appliedAt: 'desc' },
  });

  return {
    applications: applications.map(toApplicationDto),
    summary: {
      total: applications.length,
      pending: applications.filter((a) => a.status === 'pending').length,
      accepted: applications.filter((a) => a.status === 'accepted').length,
      rejected: applications.filter((a) => a.status === 'rejected').length,
    },
  };
};

export const getAllApplications = async (filters = {}) => {
  const allowed = ['pending', 'accepted', 'rejected'];
  const where = {};

  if (filters.status && filters.status !== 'all') {
    if (!allowed.includes(filters.status)) throw httpError(400, 'Invalid application status filter');
    where.status = filters.status;
  }

  const applications = await prisma.volunteerApplication.findMany({
    where,
    include: {
      opportunity: {
        include: {
          creator: { select: { id: true, name: true } },
          _count: { select: { applications: true } },
        },
      },
      user: { select: { id: true, name: true, email: true } },
    },
    orderBy: { appliedAt: 'desc' },
  });

  return applications.map(toApplicationDto);
};

export const changeApplicationStatus = async (applicationId, newStatus, actor) => {
  if (!actor) throw httpError(401, 'Authentication required');
  if (actor.role !== 'admin') throw httpError(403, 'Access denied');

  const appId = parseId(applicationId, 'application id');
  if (!['accepted', 'rejected'].includes(newStatus)) {
    throw httpError(400, 'Status must be "accepted" or "rejected"');
  }

  const existing = await prisma.volunteerApplication.findUnique({ where: { id: appId } });
  if (!existing) throw httpError(404, 'Application not found');
  if (existing.status === newStatus) throw httpError(409, `Application is already ${newStatus}`);

  const goingToAccepted = newStatus === 'accepted';
  const goingFromAccepted = existing.status === 'accepted';
  let updated;

  if (goingToAccepted) {
    updated = await prisma.$transaction(async (tx) => {
      const opp = await tx.volunteerOpportunity.findUnique({
        where: { id: existing.opportunityId },
      });

      if (!opp) throw httpError(404, 'Opportunity not found');

      const spotResult = await tx.volunteerOpportunity.updateMany({
        where: { id: existing.opportunityId, spotsTaken: { lt: opp.spotsTotal } },
        data: { spotsTaken: { increment: 1 } },
      });

      if (spotResult.count === 0) {
        throw httpError(400, 'Opportunity is full — cannot accept more volunteers');
      }

      return tx.volunteerApplication.update({
        where: { id: appId },
        data: { status: 'accepted' },
        include: {
          opportunity: {
            include: {
              creator: { select: { id: true, name: true } },
              _count: { select: { applications: true } },
            },
          },
          user: { select: { id: true, name: true, email: true } },
        },
      });
    });
  } else if (goingFromAccepted) {
    updated = await prisma.$transaction(async (tx) => {
      await tx.volunteerOpportunity.updateMany({
        where: { id: existing.opportunityId, spotsTaken: { gt: 0 } },
        data: { spotsTaken: { decrement: 1 } },
      });

      return tx.volunteerApplication.update({
        where: { id: appId },
        data: { status: 'rejected' },
        include: {
          opportunity: {
            include: {
              creator: { select: { id: true, name: true } },
              _count: { select: { applications: true } },
            },
          },
          user: { select: { id: true, name: true, email: true } },
        },
      });
    });
  } else {
    updated = await prisma.volunteerApplication.update({
      where: { id: appId },
      data: { status: 'rejected' },
      include: {
        opportunity: {
          include: {
            creator: { select: { id: true, name: true } },
            _count: { select: { applications: true } },
          },
        },
        user: { select: { id: true, name: true, email: true } },
      },
    });
  }

  await sendNotificationSafely(() =>
    notificationsService.createUserNotification({
      userId: updated.userId,
      title: newStatus === 'accepted' ? 'Volunteer Application Accepted' : 'Volunteer Application Rejected',
      message: newStatus === 'accepted'
        ? `Your application for "${updated.opportunity.title}" has been accepted. We look forward to working with you!`
        : `Your application for "${updated.opportunity.title}" has been rejected. Thank you for your interest.`,
      type: 'volunteer',
    })
  );

  return toApplicationDto(updated);
};

export default {
  getAllOpportunities,
  createNewOpportunity,
  changeOpportunityStatus,
  findOpportunityById,
  submitApplication,
  getUserApplications,
  getAllApplications,
  changeApplicationStatus,
};