import prisma from '../../config/prisma.js';

// Allowed values from Prisma Schema
const REQUEST_STATUSES = [
  'pending',
  'approved',
  'in_progress',
  'completed',
  'rejected',
  'cancelled'
];

const REQUEST_URGENCIES = ['low', 'medium', 'high', 'critical'];

// Validate IDs
const parseId = (id, fieldName = 'id') => {
  const parsedId = Number(id);

  if (!Number.isInteger(parsedId) || parsedId <= 0) {
    throw new Error(`Invalid ${fieldName}`);
  }

  return parsedId;
};

// Get all requests
export const getAllRequests = async (filters = {}) => {
  const where = {};

  if (filters.status) {
    if (!REQUEST_STATUSES.includes(filters.status)) {
      throw new Error('Invalid request status');
    }

    where.status = filters.status;
  }

  if (filters.urgency) {
    if (!REQUEST_URGENCIES.includes(filters.urgency)) {
      throw new Error('Invalid urgency level');
    }

    where.urgency = filters.urgency;
  }

  if (filters.category) {
    where.category = filters.category;
  }

  if (filters.region) {
    where.region = filters.region;
  }

  if (filters.userId !== undefined) {
    where.userId = parseId(filters.userId, 'userId');
  }

  return prisma.helpRequest.findMany({
    where,
    include: {
      user: true,
      offers: {
        include: {
          user: true
        }
      }
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
};

// Create a new request
export const createNewRequest = async (requestData) => {
  const {
    userId,
    title,
    category,
    region,
    description,
    urgency,
    contactPhone
  } = requestData;

  if (!title || !title.trim()) {
    throw new Error('Title is required');
  }

  if (!category || !category.trim()) {
    throw new Error('Category is required');
  }

  if (!region || !region.trim()) {
    throw new Error('Region is required');
  }

  if (!description || !description.trim()) {
    throw new Error('Description is required');
  }

  // Validate urgency
  let parsedUrgency = 'medium';
  if (urgency) {
    if (!REQUEST_URGENCIES.includes(urgency)) {
      throw new Error('Invalid urgency level');
    }
    parsedUrgency = urgency;
  }

  // Validate userId exists
  const parsedUserId = parseId(userId, 'userId');
  const user = await prisma.user.findUnique({
    where: { id: parsedUserId }
  });

  if (!user) {
    throw new Error('User not found');
  }

  const data = {
    userId: parsedUserId,
    title: title.trim(),
    category: category.trim(),
    region: region.trim(),
    description: description.trim(),
    urgency: parsedUrgency,
    status: 'pending',
    contactPhone: contactPhone ? contactPhone.trim() : null
  };

  return prisma.helpRequest.create({
    data,
    include: {
      user: true,
      offers: {
        include: {
          user: true
        }
      }
    }
  });
};

// Find request by ID
export const findRequestById = async (id) => {
  const requestId = parseId(id);

  return prisma.helpRequest.findUnique({
    where: {
      id: requestId
    },
    include: {
      user: true,
      offers: {
        include: {
          user: true
        }
      }
    }
  });
};

// Update request by ID
export const updateRequestById = async (id, data) => {
  const requestId = parseId(id);

  // Validate the request exists
  const request = await prisma.helpRequest.findUnique({
    where: { id: requestId }
  });

  if (!request) {
    throw new Error('Request not found');
  }

  // Don't allow updates if request is completed, rejected, or cancelled
  if (['completed', 'rejected', 'cancelled'].includes(request.status)) {
    throw new Error(`Cannot update request with status: ${request.status}`);
  }

  const updateData = {};

  if (data.title !== undefined) {
    if (!data.title || !data.title.trim()) {
      throw new Error('Title cannot be empty');
    }
    updateData.title = data.title.trim();
  }

  if (data.category !== undefined) {
    if (!data.category || !data.category.trim()) {
      throw new Error('Category cannot be empty');
    }
    updateData.category = data.category.trim();
  }

  if (data.region !== undefined) {
    if (!data.region || !data.region.trim()) {
      throw new Error('Region cannot be empty');
    }
    updateData.region = data.region.trim();
  }

  if (data.description !== undefined) {
    if (!data.description || !data.description.trim()) {
      throw new Error('Description cannot be empty');
    }
    updateData.description = data.description.trim();
  }

  if (data.urgency !== undefined) {
    if (!REQUEST_URGENCIES.includes(data.urgency)) {
      throw new Error('Invalid urgency level');
    }
    updateData.urgency = data.urgency;
  }

  if (data.contactPhone !== undefined) {
    updateData.contactPhone = data.contactPhone ? data.contactPhone.trim() : null;
  }

  return prisma.helpRequest.update({
    where: { id: requestId },
    data: updateData,
    include: {
      user: true,
      offers: {
        include: {
          user: true
        }
      }
    }
  });
};

// Delete request by ID
export const deleteRequestById = async (id) => {
  const requestId = parseId(id);

  // Check if request exists
  const request = await prisma.helpRequest.findUnique({
    where: { id: requestId }
  });

  if (!request) {
    throw new Error('Request not found');
  }

  // Only allow deletion of pending requests or mark as cancelled
  if (request.status !== 'pending') {
    throw new Error(`Cannot delete request with status: ${request.status}`);
  }

  // Delete associated offers first due to foreign key constraint
  await prisma.helpRequestOffer.deleteMany({
    where: { requestId: requestId }
  });

  return prisma.helpRequest.delete({
    where: { id: requestId }
  });
};

// Update request status
export const updateStatus = async (id, status) => {
  const requestId = parseId(id);

  if (!status || !status.trim()) {
    throw new Error('Status is required');
  }

  const parsedStatus = status.trim();

  if (!REQUEST_STATUSES.includes(parsedStatus)) {
    throw new Error('Invalid request status');
  }

  // Validate request exists
  const request = await prisma.helpRequest.findUnique({
    where: { id: requestId }
  });

  if (!request) {
    throw new Error('Request not found');
  }

  // Prevent status transitions from terminal states
  if (['completed', 'rejected', 'cancelled'].includes(request.status)) {
    throw new Error(`Cannot update status of request with status: ${request.status}`);
  }

  return prisma.helpRequest.update({
    where: { id: requestId },
    data: { status: parsedStatus },
    include: {
      user: true,
      offers: {
        include: {
          user: true
        }
      }
    }
  });
};

export default {
  getAllRequests,
  createNewRequest,
  findRequestById,
  updateRequestById,
  deleteRequestById,
  updateStatus
};
