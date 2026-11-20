import * as requestsService from './requests.service.js';

// Handle request errors
const handleError = (error, res, next) => {
  if (
    typeof error.message === 'string' &&
    (
      error.message.startsWith('Invalid') ||
      error.message.includes('is required') ||
      error.message.includes('cannot be empty') ||
      error.message.includes('Cannot update') ||
      error.message.includes('Cannot delete') ||
      error.message === 'User not found' ||
      error.message === 'Request not found'
    )
  ) {
    return res.status(
      error.message === 'Request not found' || error.message === 'User not found' ? 404 : 400
    ).json({
      success: false,
      message: error.message
    });
  }

  if (error.code === 'P2025') {
    return res.status(404).json({
      success: false,
      message: 'Request not found'
    });
  }

  next(error);
};

// Get all requests
export const getRequests = async (req, res, next) => {
  try {
    const requests = await requestsService.getAllRequests(req.query);

    res.status(200).json({
      success: true,
      message: 'Requests retrieved successfully',
      data: requests
    });
  } catch (error) {
    console.error('REQUESTS ERROR:', error);
    console.error('ERROR CODE:', error.code);
    console.error('ERROR META:', error.meta);

    handleError(error, res, next);
  }
};

// Create a new request
export const createRequest = async (req, res, next) => {
  try {
    const request = await requestsService.createNewRequest(req.body);

    res.status(201).json({
      success: true,
      message: 'Request created successfully',
      data: request
    });
  } catch (error) {
    console.error('CREATE REQUEST ERROR:', error);

    handleError(error, res, next);
  }
};

// Get request by ID
export const getRequestById = async (req, res, next) => {
  try {
    const request = await requestsService.findRequestById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Request not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Request retrieved successfully',
      data: request
    });
  } catch (error) {
    console.error('GET REQUEST ERROR:', error);

    handleError(error, res, next);
  }
};

// Update request
export const updateRequest = async (req, res, next) => {
  try {
    const request = await requestsService.updateRequestById(
      req.params.id,
      req.body
    );

    res.status(200).json({
      success: true,
      message: 'Request updated successfully',
      data: request
    });
  } catch (error) {
    console.error('UPDATE REQUEST ERROR:', error);

    handleError(error, res, next);
  }
};

// Delete request
export const deleteRequest = async (req, res, next) => {
  try {
    await requestsService.deleteRequestById(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Request deleted successfully'
    });
  } catch (error) {
    console.error('DELETE REQUEST ERROR:', error);

    handleError(error, res, next);
  }
};

// Update request status
export const updateRequestStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    const request = await requestsService.updateStatus(
      req.params.id,
      status
    );

    res.status(200).json({
      success: true,
      message: 'Request status updated successfully',
      data: request
    });
  } catch (error) {
    console.error('UPDATE REQUEST STATUS ERROR:', error);

    handleError(error, res, next);
  }
};

export default {
  getRequests,
  createRequest,
  getRequestById,
  updateRequest,
  deleteRequest,
  updateRequestStatus
};
