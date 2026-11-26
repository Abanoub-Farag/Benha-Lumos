import prisma from '../../config/prisma.js';
import { z } from 'zod';

// ─── Helpers ─────────────────────────────────────────────────────────────────

// Create an error with an HTTP status code attached
const httpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Parse and validate a param/query value as a positive integer
const parseId = (value, fieldName = 'id') => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw httpError(400, `Invalid ${fieldName}`);
  }
  return id;
};

// Accept "On-site", "on-site", "on_site" → "on_site" (the DB enum value)
const normalizeOpportunityType = (value) => {
  if (!value) return value;
  const map = {
    'on-site': 'on_site',
    'onsite':  'on_site',
    'on_site': 'on_site',
    'remote':  'remote',
    'hybrid':  'hybrid',
  };
  return map[value.toLowerCase()] ?? value.toLowerCase();
};

// ─── Validation schemas ───────────────────────────────────────────────────────

const VALID_OPP_TYPES     = ['remote', 'on_site', 'hybrid'];
const VALID_OPP_STATUSES  = ['open', 'closed', 'paused'];

const createOpportunitySchema = z.object({
  title: z
    .string().trim()
    .min(3,   'Title must be at least 3 characters')
    .max(255, 'Title must not exceed 255 characters'),
  category: z
    .string().trim()
    .min(1,   'Category is required')
    .max(100, 'Category must not exceed 100 characters'),
  opportunityType: z
    .string().min(1, 'opportunityType is required')
    .transform(normalizeOpportunityType)
    .refine((v) => VALID_OPP_TYPES.includes(v), {
      message: 'opportunityType must be remote, on_site, or hybrid',
    }),
  location: z.string().trim().max(255).optional().nullable(),
  description: z
    .string().trim()
    .min(10, 'Description must be at least 10 characters'),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'startDate must be YYYY-MM-DD'),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'endDate must be YYYY-MM-DD')
    .optional().nullable(),
  spotsTotal: z
    .union([z.number(), z.string()])
    .pipe(z.coerce.number().int().min(1, 'spotsTotal must be at least 1'))
    .optional()
    .default(10),
  status: z
    .enum(['open', 'closed', 'paused'])
    .optional()
    .default('open'),
});

const applySchema = z.object({
  phone: z.string().trim().max(20).optional().nullable(),
  notes: z.string().trim().optional().nullable(),
});

// ─── DTOs ─────────────────────────────────────────────────────────────────────

// Convert a DB opportunity row into a clean response object
const toOpportunityDto = (opp) => {
  const spotsLeft = opp.spotsTotal - opp.spotsTaken;
  return {
    id: opp.id,
    title: opp.title,
    category: opp.category,
    opportunityType: opp.opportunityType,
    location: opp.location ?? null,
    description: opp.description,
    startDate: opp.startDate
      ? new Date(opp.startDate).toISOString().split('T')[0]
      : null,
    endDate: opp.endDate
      ? new Date(opp.endDate).toISOString().split('T')[0]
      : null,
    spotsTotal: opp.spotsTotal,
    spotsTaken: opp.spotsTaken,
    spotsLeft,
    isFull: spotsLeft <= 0,
    status: opp.status,
    createdBy: opp.createdBy ?? null,
    // Only present when the creator relation was included
    ...(opp.creator
      ? { organizer: { id: opp.creator.id, name: opp.creator.name } }
      : {}),
    // Only present when the _count relation was included
    ...(opp._count !== undefined
      ? { applicationsCount: opp._count.applications }
      : {}),
    createdAt: opp.createdAt.toISOString(),
    updatedAt: opp.updatedAt.toISOString(),
  };
};

// Convert a DB application row into a clean response object
const toApplicationDto = (app) => ({
  id: app.id,
  opportunityId: app.opportunityId,
  userId: app.userId,
  phone: app.phone ?? null,
  notes: app.notes ?? null,
  status: app.status,
  appliedAt: app.appliedAt.toISOString(),
  updatedAt: app.updatedAt.toISOString(),
  // Only present when the opportunity relation was included
  ...(app.opportunity
    ? { opportunity: toOpportunityDto(app.opportunity) }
    : {}),
  // Only present when the user relation was included (admin view)
  ...(app.user
    ? { applicant: { id: app.user.id, name: app.user.name, email: app.user.email } }
    : {}),
});

// ─── Service functions ────────────────────────────────────────────────────────

// GET /volunteers/opportunities
// Public: returns only 'open' opportunities.
// Admin: returns all, optionally filtered by status/category/location/type.
export const getAllOpportunities = async (filters, actor = null) => {
  const {
    category,
    location,
    status,
    opportunityType,
    q,
    page  = 1,
    limit = 20,
  } = filters || {};

  const isAdmin  = actor?.role === 'admin';
  const pageNum  = Math.max(1, Number(page)  || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip     = (pageNum - 1) * limitNum;

  const where = {};

  if (!isAdmin) {
    where.status = 'open';
  } else if (status && status !== 'all') {
    if (!VALID_OPP_STATUSES.includes(status)) {
      throw httpError(400, 'Invalid status filter');
    }
    where.status = status;
  }

  if (category) {
    where.category = { contains: category, mode: 'insensitive' };
  }

  if (location) {
    where.location = { contains: location, mode: 'insensitive' };
  }

  if (opportunityType) {
    const normalized = normalizeOpportunityType(opportunityType);
    if (!VALID_OPP_TYPES.includes(normalized)) {
      throw httpError(400, 'Invalid opportunityType filter');
    }
    where.opportunityType = normalized;
  }

  if (q && q.trim()) {
    where.title = { contains: q.trim(), mode: 'insensitive' };
  }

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
    meta: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

// POST /volunteers/opportunities  (admin only)
// Creates a new volunteer opportunity.
export const createNewOpportunity = async (opportunityData, actor) => {
  if (!actor)               throw httpError(401, 'Authentication required');
  if (actor.role !== 'admin') throw httpError(403, 'Access denied');

  const result = createOpportunitySchema.safeParse(opportunityData);
  if (!result.success) {
    const issues = result.error.issues.map((i) => ({
      field: i.path.join('.'),
      message: i.message,
    }));
    const err = httpError(400, 'Validation failed');
    err.errors = issues;
    throw err;
  }

  const data = result.data;

  // startDate must not be in the past
  const today = new Date().toISOString().split('T')[0];
  if (data.startDate < today) {
    throw httpError(400, 'startDate cannot be in the past');
  }

  // endDate must come after startDate when provided
  if (data.endDate && data.endDate <= data.startDate) {
    throw httpError(400, 'endDate must be after startDate');
  }

  const opportunity = await prisma.volunteerOpportunity.create({
    data: {
      title:           data.title,
      category:        data.category,
      opportunityType: data.opportunityType,
      location:        data.location ?? null,
      description:     data.description,
      startDate:       new Date(data.startDate),
      endDate:         data.endDate ? new Date(data.endDate) : null,
      spotsTotal:      data.spotsTotal,
      status:          data.status,
      createdBy:       actor.id,
    },
    include: {
      creator: { select: { id: true, name: true } },
      _count:  { select: { applications: true } },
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
    include: { creator: { select: { id: true, name: true } }, _count: { select: { applications: true } } },
  });
  return toOpportunityDto(opportunity);
};

// GET /volunteers/opportunities/:id
// Public: only returns open opportunities. Admin sees all statuses.
export const findOpportunityById = async (id, actor = null) => {
  const opportunityId = parseId(id, 'opportunity id');
  const isAdmin       = actor?.role === 'admin';

  const opportunity = await prisma.volunteerOpportunity.findUnique({
    where: { id: opportunityId },
    include: {
      creator: { select: { id: true, name: true } },
      _count:  { select: { applications: true } },
    },
  });

  if (!opportunity) {
    throw httpError(404, 'Opportunity not found');
  }

  // Non-admin: 404 instead of revealing that a non-open opportunity exists
  if (!isAdmin && opportunity.status !== 'open') {
    throw httpError(404, 'Opportunity not found');
  }

  return toOpportunityDto(opportunity);
};

// POST /volunteers/opportunities/:id/apply  (authenticated users)
// Submits an application. One per user per opportunity (DB unique constraint).
export const submitApplication = async (opportunityId, userId, applicationData) => {
  const oppId = parseId(opportunityId, 'opportunity id');

  const opportunity = await prisma.volunteerOpportunity.findUnique({
    where: { id: oppId },
  });

  if (!opportunity) {
    throw httpError(404, 'Opportunity not found');
  }

  if (opportunity.status !== 'open') {
    throw httpError(400, 'Opportunity is not open for applications');
  }

  if (opportunity.spotsTaken >= opportunity.spotsTotal) {
    throw httpError(400, 'Opportunity is full');
  }

  // Validate optional body fields
  const result = applySchema.safeParse(applicationData);
  if (!result.success) {
    const issues = result.error.issues.map((i) => ({
      field: i.path.join('.'),
      message: i.message,
    }));
    const err = httpError(400, 'Validation failed');
    err.errors = issues;
    throw err;
  }

  const data = result.data;

  // The DB unique constraint (opportunityId, userId) will raise P2002 if the
  // user already applied — the controller handles that and returns 409.
  const application = await prisma.volunteerApplication.create({
    data: {
      opportunityId: oppId,
      userId,
      phone:  data.phone ?? null,
      notes:  data.notes ?? null,
      status: 'pending',
    },
    include: {
      opportunity: {
        include: {
          creator: { select: { id: true, name: true } },
          _count:  { select: { applications: true } },
        },
      },
    },
  });

  return toApplicationDto(application);
};

// GET /volunteers/applications/my  (authenticated users)
// Returns the calling user's own applications plus a summary counts object.
export const getUserApplications = async (userId) => {
  const applications = await prisma.volunteerApplication.findMany({
    where: { userId },
    include: {
      opportunity: {
        include: {
          creator: { select: { id: true, name: true } },
          _count:  { select: { applications: true } },
        },
      },
    },
    orderBy: { appliedAt: 'desc' },
  });

  const summary = {
    total:    applications.length,
    pending:  applications.filter((a) => a.status === 'pending').length,
    accepted: applications.filter((a) => a.status === 'accepted').length,
    rejected: applications.filter((a) => a.status === 'rejected').length,
  };

  return {
    applications: applications.map(toApplicationDto),
    summary,
  };
};

// Admin application queue, with applicant and opportunity details for moderation.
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
      opportunity: { include: { creator: { select: { id: true, name: true } }, _count: { select: { applications: true } } } },
      user: { select: { id: true, name: true, email: true } },
    },
    orderBy: { appliedAt: 'desc' },
  });
  return applications.map(toApplicationDto);
};

// PATCH /volunteers/applications/:id/status  (admin only)
// Changes an application status. Handles spotsTaken in both directions atomically.
//
// Transitions and their spot effects:
//   pending  → accepted : increment spotsTaken (with capacity guard)
//   rejected → accepted : increment spotsTaken (with capacity guard)
//   accepted → rejected : decrement spotsTaken (never below 0)
//   pending  → rejected : no spot change
//   any      → same     : 409
export const changeApplicationStatus = async (applicationId, newStatus, actor) => {
  if (!actor)               throw httpError(401, 'Authentication required');
  if (actor.role !== 'admin') throw httpError(403, 'Access denied');

  const appId = parseId(applicationId, 'application id');

  if (!['accepted', 'rejected'].includes(newStatus)) {
    throw httpError(400, 'Status must be "accepted" or "rejected"');
  }

  // Fetch the current state before the transaction
  const existing = await prisma.volunteerApplication.findUnique({
    where: { id: appId },
  });

  if (!existing) {
    throw httpError(404, 'Application not found');
  }

  if (existing.status === newStatus) {
    throw httpError(409, `Application is already ${newStatus}`);
  }

  const goingToAccepted = newStatus === 'accepted';
  const goingFromAccepted = existing.status === 'accepted';

  let updated;

  if (goingToAccepted) {
    // ── Accept (pending → accepted  OR  rejected → accepted) ─────────────────
    // updateMany with a WHERE guard is the only safe way to increment and
    // check capacity atomically under READ COMMITTED isolation in PostgreSQL.
    updated = await prisma.$transaction(async (tx) => {
      // Read spotsTotal first (also gives us a 404 if the opportunity is gone).
      const opp = await tx.volunteerOpportunity.findUnique({
        where: { id: existing.opportunityId },
      });

      if (!opp) {
        throw httpError(404, 'Opportunity not found');
      }

      // Atomic increment: only succeeds when spotsTaken < spotsTotal.
      // count === 0 means the row was full at the moment of the update.
      const spotResult = await tx.volunteerOpportunity.updateMany({
        where: { id: existing.opportunityId, spotsTaken: { lt: opp.spotsTotal } },
        data:  { spotsTaken: { increment: 1 } },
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
              _count:  { select: { applications: true } },
            },
          },
          user: { select: { id: true, name: true, email: true } },
        },
      });
    });

  } else if (goingFromAccepted) {
    // ── Reject from accepted (accepted → rejected): decrement, never below 0 ──
    updated = await prisma.$transaction(async (tx) => {
      await tx.volunteerOpportunity.updateMany({
        where: { id: existing.opportunityId, spotsTaken: { gt: 0 } },
        data:  { spotsTaken: { decrement: 1 } },
      });

      return tx.volunteerApplication.update({
        where: { id: appId },
        data: { status: 'rejected' },
        include: {
          opportunity: {
            include: {
              creator: { select: { id: true, name: true } },
              _count:  { select: { applications: true } },
            },
          },
          user: { select: { id: true, name: true, email: true } },
        },
      });
    });

  } else {
    // ── Pending → rejected: no spot change needed ─────────────────────────────
    updated = await prisma.volunteerApplication.update({
      where: { id: appId },
      data: { status: 'rejected' },
      include: {
        opportunity: {
          include: {
            creator: { select: { id: true, name: true } },
            _count:  { select: { applications: true } },
          },
        },
        user: { select: { id: true, name: true, email: true } },
      },
    });
  }

  // ── Notification (outside the transaction, per Q1 instructions) ──────────────
  // Runs after the DB work is committed. Failure here only logs — it never
  // breaks the status update that was already saved.
  try {
    const notifTitle =
      newStatus === 'accepted'
        ? 'Volunteer application accepted'
        : 'Volunteer application rejected';

    const notifMessage =
      newStatus === 'accepted'
        ? `Your application for "${updated.opportunity.title}" has been accepted. We look forward to working with you!`
        : `Your application for "${updated.opportunity.title}" has been rejected. Thank you for your interest.`;

    await prisma.notification.create({
      data: {
        userId:  updated.userId,
        title:   notifTitle,
        message: notifMessage,
        type:    'volunteer',
      },
    });
  } catch (notifError) {
    console.error('Failed to create volunteer notification:', notifError);
  }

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
