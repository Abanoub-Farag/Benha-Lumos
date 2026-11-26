import * as volunteersService from './volunteers.service.js';

// ─── Auth helpers (same pattern as campaigns) ─────────────────────────────────

// Require any authenticated user; throws 401 if missing
const requireUser = (req) => {
  if (!req.user) {
    const error = new Error('Authentication required');
    error.statusCode = 401;
    throw error;
  }
  return req.user;
};

// Require admin role; throws 401 if not logged in, 403 if not admin
const requireAdmin = (req) => {
  const user = requireUser(req);
  if (user.role !== 'admin') {
    const error = new Error('Access denied');
    error.statusCode = 403;
    throw error;
  }
  return user;
};

// Build a minimal actor object from req.user (null-safe)
const getActor = (req) => {
  if (!req.user) return null;
  return { id: req.user.id, role: req.user.role };
};

// ─── Error handler ────────────────────────────────────────────────────────────

const handleError = (error, res, next) => {
  // Validation errors with a list of field issues
  if (error.statusCode === 400 && error.errors) {
    return res.status(400).json({
      success: false,
      message: error.message || 'Validation failed',
      errors:  error.errors,
    });
  }

  // Any error that already has a status code (from httpError in the service)
  if (error.statusCode) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  // Prisma: record not found
  if (error.code === 'P2025') {
    return res.status(404).json({
      success: false,
      message: 'Record not found',
    });
  }

  // Prisma: unique constraint violation (e.g. applying twice)
  if (error.code === 'P2002') {
    return res.status(409).json({
      success: false,
      message: 'You have already applied for this opportunity',
    });
  }

  // Unknown error — pass to Express error middleware
  next(error);
};

// ─── Controllers ──────────────────────────────────────────────────────────────

// GET /volunteers/opportunities
// Public: returns only open opportunities.
// Admin: returns all, with optional filters (status, category, location, type, q, page, limit).
export const getOpportunities = async (req, res, next) => {
  try {
    const actor  = getActor(req);
    const result = await volunteersService.getAllOpportunities(req.query, actor);

    res.status(200).json({
      success: true,
      message: 'Opportunities retrieved successfully',
      data:    result.data,
      meta:    result.meta,
    });
  } catch (error) {
    handleError(error, res, next);
  }
};

// POST /volunteers/opportunities
// Admin only. Creates a new volunteer opportunity.
export const createOpportunity = async (req, res, next) => {
  try {
    // Auth check happens inside the service so the controller stays thin,
    // but we also read the actor here to pass it down.
    const actor       = getActor(req);
    const opportunity = await volunteersService.createNewOpportunity(req.body, actor);

    res.status(201).json({
      success: true,
      message: 'Opportunity created successfully',
      data:    opportunity,
    });
  } catch (error) {
    handleError(error, res, next);
  }
};

export const updateOpportunityStatus = async (req, res, next) => {
  try {
    const actor = getActor(req);
    const opportunity = await volunteersService.changeOpportunityStatus(req.params.id, req.body.status, actor);
    res.status(200).json({ success: true, message: 'Opportunity status updated successfully', data: opportunity });
  } catch (error) { handleError(error, res, next); }
};

// GET /volunteers/opportunities/:id
// Public: only open opportunities. Admin sees all statuses.
export const getOpportunityById = async (req, res, next) => {
  try {
    const actor       = getActor(req);
    const opportunity = await volunteersService.findOpportunityById(req.params.id, actor);

    res.status(200).json({
      success: true,
      message: 'Opportunity retrieved successfully',
      data:    opportunity,
    });
  } catch (error) {
    handleError(error, res, next);
  }
};

// POST /volunteers/opportunities/:id/apply
// Authenticated users only. Submits a volunteer application.
export const applyForOpportunity = async (req, res, next) => {
  try {
    const user        = requireUser(req);
    const application = await volunteersService.submitApplication(
      req.params.id,
      user.id,
      req.body,
    );

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      data:    application,
    });
  } catch (error) {
    handleError(error, res, next);
  }
};

// GET /volunteers/applications/my
// Authenticated users only. Returns the caller's own applications + summary counts.
export const getMyApplications = async (req, res, next) => {
  try {
    const user   = requireUser(req);
    const result = await volunteersService.getUserApplications(user.id);

    res.status(200).json({
      success: true,
      message: 'Your applications retrieved successfully',
      data:    result,
    });
  } catch (error) {
    handleError(error, res, next);
  }
};

export const getAllApplications = async (req, res, next) => {
  try {
    requireAdmin(req);
    const applications = await volunteersService.getAllApplications(req.query);
    res.status(200).json({ success: true, message: 'Applications retrieved successfully', data: applications });
  } catch (error) {
    handleError(error, res, next);
  }
};

// PATCH /volunteers/applications/:id/status
// Admin only. Changes an application to 'accepted' or 'rejected'.
// Automatically adjusts spotsTaken on the opportunity inside a transaction.
export const updateApplicationStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'status is required in the request body',
      });
    }

    const actor       = getActor(req);
    const application = await volunteersService.changeApplicationStatus(
      req.params.id,
      status,
      actor,
    );

    res.status(200).json({
      success: true,
      message: `Application ${status} successfully`,
      data:    application,
    });
  } catch (error) {
    handleError(error, res, next);
  }
};

export default {
  getOpportunities,
  createOpportunity,
  updateOpportunityStatus,
  getOpportunityById,
  applyForOpportunity,
  getMyApplications,
  getAllApplications,
  updateApplicationStatus,
};
