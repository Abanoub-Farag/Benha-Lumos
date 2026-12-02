import prisma from '../../config/prisma.js';
import AppError from '../../utils/AppError.js';
import * as notificationsService from '../notifications/notifications.service.js';

const REQUEST_STATUSES = [
  'pending',
  'approved',
  'in_progress',
  'completed',
  'rejected',
  'cancelled'
];

const REQUEST_URGENCIES = ['low', 'medium', 'high', 'critical'];

// Send notifications without interrupting the main operation
const sendNotificationSafely = async (callback) => {
  try {
    await callback();
  } catch (error) {
    console.error('Failed to send notification:', error);
  }
};

const parseId = (id, fieldName = 'id') => {
  const parsedId = Number(id);

  if (!Number.isInteger(parsedId) || parsedId <= 0) {
    throw new AppError(`Invalid ${fieldName}`, 400);
  }

  return parsedId;
};

const sanitizeRequest = (request, currentUser) => {
  if (!request) return null;

  const isOwner = currentUser && request.userId === currentUser.id;
  const isAdmin = currentUser && currentUser.role === 'admin';

  const hasAcceptedOffer = currentUser && request.offers?.some(
    (offer) => offer.userId === currentUser.id && offer.status === 'accepted'
  );

  const canSeePhone = isOwner || isAdmin || hasAcceptedOffer;

  const result = { ...request };

  if (!canSeePhone) {
    result.contactPhone = null;
  }

  return result;
};

const defaultInclude = {
  user: {
    select: {
      id: true,
      name: true
    }
  },
  offers: {
    select: {
      id: true,
      requestId: true,
      userId: true,
      message: true,
      status: true,
      createdAt: true,
      user: {
        select: {
          id: true,
          name: true
        }
      }
    }
  }
};

/**
 * Get all requests with search, filters, and pagination
 */
export const getAllRequests = async (filters = {}, currentUser = null) => {
  const where = {};
  const isAdmin = currentUser?.role === 'admin';

  // Whitelist filters
  if (filters.status) {
    if (!REQUEST_STATUSES.includes(filters.status)) {
      throw new AppError('Invalid request status', 400);
    }

    // Only admins or owners browsing their own requests can choose non-approved status
    if (
      isAdmin ||
      (filters.userId && currentUser && Number(filters.userId) === currentUser.id)
    ) {
      where.status = filters.status;
    } else {
      where.status = 'approved';
    }
  } else {
    // Public/normal browse default: show only approved requests
    if (
      !isAdmin &&
      !(filters.userId && currentUser && Number(filters.userId) === currentUser.id)
    ) {
      where.status = 'approved';
    }
  }

  if (filters.urgency) {
    if (!REQUEST_URGENCIES.includes(filters.urgency)) {
      throw new AppError('Invalid urgency level', 400);
    }

    where.urgency = filters.urgency;
  }

  if (
    filters.category &&
    typeof filters.category === 'string' &&
    filters.category.trim() &&
    filters.category !== 'all'
  ) {
    where.category = filters.category.trim();
  }

  if (
    filters.region &&
    typeof filters.region === 'string' &&
    filters.region.trim()
  ) {
    where.region = filters.region.trim();
  }

  if (filters.userId !== undefined && filters.userId !== '') {
    where.userId = parseId(filters.userId, 'userId');
  }

  // Search case-insensitive contains on title, description, and category
  if (
    filters.search &&
    typeof filters.search === 'string' &&
    filters.search.trim()
  ) {
    const searchTerm = filters.search.trim();

    where.OR = [
      { title: { contains: searchTerm, mode: 'insensitive' } },
      { description: { contains: searchTerm, mode: 'insensitive' } },
      { category: { contains: searchTerm, mode: 'insensitive' } }
    ];
  }

  // Pagination: default 12, max 50
  const page = Math.max(1, parseInt(filters.page, 10) || 1);
  const rawLimit = parseInt(filters.limit, 10) || 12;
  const limit = Math.min(Math.max(1, rawLimit), 50);
  const skip = (page - 1) * limit;

  const [total, items] = await Promise.all([
    prisma.helpRequest.count({ where }),
    prisma.helpRequest.findMany({
      where,
      skip,
      take: limit,
      include: defaultInclude,
      orderBy: {
        createdAt: 'desc'
      }
    })
  ]);

  const sanitizedItems = items.map(
    (item) => sanitizeRequest(item, currentUser)
  );

  const totalPages = Math.ceil(total / limit) || 1;

  return {
    items: sanitizedItems,
    page,
    limit,
    total,
    totalPages
  };
};

/**
 * Get current user's requests
 */
export const getMyRequests = async (filters = {}, currentUser) => {
  if (!currentUser) {
    throw new AppError('Authentication required', 401);
  }

  return getAllRequests(
    { ...filters, userId: currentUser.id },
    currentUser
  );
};

/**
 * Create a new request (owner taken from currentUser.id)
 */
export const createNewRequest = async (requestData, currentUser) => {
  if (!currentUser) {
    throw new AppError('Authentication required', 401);
  }

  const {
    title,
    category,
    region,
    description,
    urgency,
    contactPhone,
    imageUrl
  } = requestData;

  if (!title || !title.trim()) {
    throw new AppError('Title is required', 400);
  }

  if (!category || !category.trim()) {
    throw new AppError('Category is required', 400);
  }

  if (!region || !region.trim()) {
    throw new AppError('Region is required', 400);
  }

  if (!description || !description.trim()) {
    throw new AppError('Description is required', 400);
  }

  let parsedUrgency = 'medium';

  if (urgency) {
    if (!REQUEST_URGENCIES.includes(urgency)) {
      throw new AppError('Invalid urgency level', 400);
    }

    parsedUrgency = urgency;
  }

  const data = {
    userId: currentUser.id,
    title: title.trim(),
    category: category.trim(),
    region: region.trim(),
    description: description.trim(),
    imageUrl: imageUrl || null,
    urgency: parsedUrgency,
    status: 'pending',
    contactPhone: contactPhone ? contactPhone.trim() : null
  };
  const request = await prisma.helpRequest.create({
    data,
    include: defaultInclude
  });

  // Notify all admins about the new help request
  await sendNotificationSafely(() =>
    notificationsService.notifyAdmins({
      title: 'New Help Request',
      message: `A new help request "${request.title}" has been submitted by ${request.user?.name || 'a user'}.`,
      type: 'request'
    })
  );

  return sanitizeRequest(request, currentUser);
};

/**
 * Find request by ID (public browse only approved unless admin or owner)
 */
export const findRequestById = async (id, currentUser = null) => {
  const requestId = parseId(id);

  const request = await prisma.helpRequest.findUnique({
    where: { id: requestId },
    include: defaultInclude
  });

  if (!request) {
    throw new AppError('Request not found', 404);
  }

  const isOwner = currentUser && request.userId === currentUser.id;
  const isAdmin = currentUser && currentUser.role === 'admin';

  if (request.status !== 'approved' && !isOwner && !isAdmin) {
    throw new AppError('Request not found', 404);
  }

  return sanitizeRequest(request, currentUser);
};

/**
 * Update request by ID (owner or admin only)
 */
export const updateRequestById = async (id, data, currentUser) => {
  const requestId = parseId(id);

  const request = await prisma.helpRequest.findUnique({
    where: { id: requestId }
  });

  if (!request) {
    throw new AppError('Request not found', 404);
  }

  const isOwner = currentUser && request.userId === currentUser.id;
  const isAdmin = currentUser && currentUser.role === 'admin';

  if (!isOwner && !isAdmin) {
    throw new AppError(
      'Forbidden: You can only update your own requests',
      403
    );
  }

  if (['completed', 'rejected', 'cancelled'].includes(request.status)) {
    throw new AppError(
      `Cannot update request with status: ${request.status}`,
      400
    );
  }

  const updateData = {};

    if (data.imageUrl !== undefined) {
    updateData.imageUrl = data.imageUrl || null;
  }

  if (data.title !== undefined) {
    if (!data.title || !data.title.trim()) {
      throw new AppError('Title cannot be empty', 400);
    }

    updateData.title = data.title.trim();
  }

  if (data.category !== undefined) {
    if (!data.category || !data.category.trim()) {
      throw new AppError('Category cannot be empty', 400);
    }

    updateData.category = data.category.trim();
  }

  if (data.region !== undefined) {
    if (!data.region || !data.region.trim()) {
      throw new AppError('Region cannot be empty', 400);
    }

    updateData.region = data.region.trim();
  }

  if (data.description !== undefined) {
    if (!data.description || !data.description.trim()) {
      throw new AppError('Description cannot be empty', 400);
    }

    updateData.description = data.description.trim();
  }

  if (data.urgency !== undefined) {
    if (!REQUEST_URGENCIES.includes(data.urgency)) {
      throw new AppError('Invalid urgency level', 400);
    }

    updateData.urgency = data.urgency;
  }

  if (data.contactPhone !== undefined) {
    updateData.contactPhone = data.contactPhone
      ? data.contactPhone.trim()
      : null;
  }

  const updatedRequest = await prisma.helpRequest.update({
    where: { id: requestId },
    data: updateData,
    include: defaultInclude
  });

  return sanitizeRequest(updatedRequest, currentUser);
};

/**
 * Delete request by ID (owner or admin only, transaction with offers first)
 */
export const deleteRequestById = async (id, currentUser) => {
  const requestId = parseId(id);

  const request = await prisma.helpRequest.findUnique({
    where: { id: requestId }
  });

  if (!request) {
    throw new AppError('Request not found', 404);
  }

  const isOwner = currentUser && request.userId === currentUser.id;
  const isAdmin = currentUser && currentUser.role === 'admin';

  if (!isOwner && !isAdmin) {
    throw new AppError(
      'Forbidden: You can only delete your own requests',
      403
    );
  }

  if (request.status !== 'pending') {
    throw new AppError(
      `Cannot delete request with status: ${request.status}`,
      400
    );
  }

  // Delete using transaction: offers first, then the request
  await prisma.$transaction([
    prisma.helpRequestOffer.deleteMany({
      where: { requestId }
    }),
    prisma.helpRequest.delete({
      where: { id: requestId }
    })
  ]);

  return true;
};

/**
 * Update request status (admin only)
 */
export const updateStatus = async (id, status, currentUser) => {
  const requestId = parseId(id);

  if (!currentUser) {
    throw new AppError('Authentication required', 401);
  }

  if (currentUser.role !== 'admin') {
    throw new AppError('Access denied', 403);
  }

  if (!status || !status.trim()) {
    throw new AppError('Status is required', 400);
  }

  const parsedStatus = status.trim();

  if (!REQUEST_STATUSES.includes(parsedStatus)) {
    throw new AppError('Invalid request status', 400);
  }

  const request = await prisma.helpRequest.findUnique({
    where: { id: requestId }
  });

  if (!request) {
    throw new AppError('Request not found', 404);
  }

  if (['completed', 'rejected', 'cancelled'].includes(request.status)) {
    throw new AppError(
      `Cannot update status of request with status: ${request.status}`,
      400
    );
  }

  const previousStatus = request.status;

  const updatedRequest = await prisma.helpRequest.update({
    where: { id: requestId },
    data: { status: parsedStatus },
    include: defaultInclude
  });

  // Notify request owner only when status actually changes
  if (previousStatus !== parsedStatus) {
    await sendNotificationSafely(() =>
      notificationsService.createUserNotification({
        userId: request.userId,
        title: 'Help Request Status Updated',
        message: `Your help request "${request.title}" status has been updated to ${parsedStatus.replace('_', ' ')}.`,
        type: 'request'
      })
    );
  }

  return sanitizeRequest(updatedRequest, currentUser);
};

/**
 * Create offer on request
 */
export const createOffer = async (requestId, data, currentUser) => {
  if (!currentUser) {
    throw new AppError('Authentication required', 401);
  }

  const parsedRequestId = parseId(requestId);

  const request = await prisma.helpRequest.findUnique({
    where: { id: parsedRequestId }
  });

  if (!request) {
    throw new AppError('Request not found', 404);
  }

  if (request.status !== 'approved') {
    throw new AppError(
      'Offers can only be made on approved requests',
      400
    );
  }

  if (request.userId === currentUser.id) {
    throw new AppError(
      'You cannot offer help on your own request',
      400
    );
  }

  const existingOffer = await prisma.helpRequestOffer.findUnique({
    where: {
      requestId_userId: {
        requestId: parsedRequestId,
        userId: currentUser.id
      }
    }
  });

  if (existingOffer) {
    throw new AppError(
      'You have already made an offer on this request',
      400
    );
  }

  const offer = await prisma.helpRequestOffer.create({
    data: {
      requestId: parsedRequestId,
      userId: currentUser.id,
      message: data.message ? data.message.trim() : null,
      status: 'pending'
    },
    select: {
      id: true,
      requestId: true,
      userId: true,
      message: true,
      status: true,
      createdAt: true,
      user: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });

  // Notify request owner about the new offer
  await sendNotificationSafely(() =>
    notificationsService.createUserNotification({
      userId: request.userId,
      title: 'New Help Offer',
      message: `${offer.user?.name || 'Someone'} has offered to help with your request "${request.title}".`,
      type: 'request'
    })
  );

  return offer;
};

/**
 * Update offer status (request owner or admin only)
 */
export const updateOfferStatus = async (offerId, status, currentUser) => {
  if (!currentUser) {
    throw new AppError('Authentication required', 401);
  }

  const parsedOfferId = parseId(offerId, 'offerId');

  if (!['accepted', 'declined'].includes(status)) {
    throw new AppError('Status must be accepted or declined', 400);
  }

  const offer = await prisma.helpRequestOffer.findUnique({
    where: { id: parsedOfferId },
    include: {
      request: true
    }
  });

  if (!offer) {
    throw new AppError('Offer not found', 404);
  }

  const isRequestOwner = offer.request.userId === currentUser.id;
  const isAdmin = currentUser.role === 'admin';

  if (!isRequestOwner && !isAdmin) {
    throw new AppError(
      'Forbidden: Only the request owner or an admin can update this offer',
      403
    );
  }

  const updatedOffer = await prisma.helpRequestOffer.update({
    where: { id: parsedOfferId },
    data: { status },
    select: {
      id: true,
      requestId: true,
      userId: true,
      message: true,
      status: true,
      createdAt: true,
      user: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });

  // Notify offer owner only when the status actually changes
  if (offer.status !== status) {
    await sendNotificationSafely(() =>
      notificationsService.createUserNotification({
        userId: offer.userId,
        title: 'Help Offer Updated',
        message: `Your offer on "${offer.request.title}" has been ${status}.`,
        type: 'request'
      })
    );
  }

  return updatedOffer;
};

export default {
  getAllRequests,
  getMyRequests,
  createNewRequest,
  findRequestById,
  updateRequestById,
  deleteRequestById,
  updateStatus,
  createOffer,
  updateOfferStatus
};