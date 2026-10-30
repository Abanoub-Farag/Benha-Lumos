import * as requestsService from './requests.service.js';

export const getRequests = async (req, res, next) => {
  try {
    // Get requests controller stub
    res.status(200).json({ message: 'Get requests endpoint stub' });
  } catch (error) {
    next(error);
  }
};

export const createRequest = async (req, res, next) => {
  try {
    // Create request controller stub
    res.status(201).json({ message: 'Create request endpoint stub' });
  } catch (error) {
    next(error);
  }
};

export const getRequestById = async (req, res, next) => {
  try {
    // Get request by id controller stub
    res.status(200).json({ message: 'Get request by id endpoint stub' });
  } catch (error) {
    next(error);
  }
};

export const updateRequest = async (req, res, next) => {
  try {
    // Update request controller stub
    res.status(200).json({ message: 'Update request endpoint stub' });
  } catch (error) {
    next(error);
  }
};

export const deleteRequest = async (req, res, next) => {
  try {
    // Delete request controller stub
    res.status(200).json({ message: 'Delete request endpoint stub' });
  } catch (error) {
    next(error);
  }
};

export const updateRequestStatus = async (req, res, next) => {
  try {
    // Update request status controller stub
    res.status(200).json({ message: 'Update request status endpoint stub' });
  } catch (error) {
    next(error);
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
