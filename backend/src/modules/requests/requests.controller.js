import * as requestsService from './requests.service.js';

export const getRequests = async (req, res, next) => {
  try {
    const data = await requestsService.getAllRequests(req.query, req.user);
    res.status(200).json({
      success: true,
      message: 'Requests retrieved successfully',
      data
    });
  } catch (error) {
    next(error);
  }
};

export const getMyRequests = async (req, res, next) => {
  try {
    const data = await requestsService.getMyRequests(req.query, req.user);
    res.status(200).json({
      success: true,
      message: 'My requests retrieved successfully',
      data
    });
  } catch (error) {
    next(error);
  }
};

export const createRequest = async (req, res, next) => {
  try {
    const requestData = {
      ...req.body,
      imageUrl: req.file ? `/uploads/${req.file.filename}` : null
    };

    const data = await requestsService.createNewRequest(requestData, req.user);

    res.status(201).json({
      success: true,
      message: 'Request created successfully',
      data
    });
  } catch (error) {
    next(error);
  }
};

export const getRequestById = async (req, res, next) => {
  try {
    const data = await requestsService.findRequestById(req.params.id, req.user);
    res.status(200).json({
      success: true,
      message: 'Request retrieved successfully',
      data
    });
  } catch (error) {
    next(error);
  }
};

export const updateRequest = async (req, res, next) => {
  try {
    const requestData = {
      ...req.body
    };

    if (req.file) {
      requestData.imageUrl = `/uploads/${req.file.filename}`;
    }

    const data = await requestsService.updateRequestById(
      req.params.id,
      requestData,
      req.user
    );

    res.status(200).json({
      success: true,
      message: 'Request updated successfully',
      data
    });
  } catch (error) {
    next(error);
  }
};

export const deleteRequest = async (req, res, next) => {
  try {
    await requestsService.deleteRequestById(req.params.id, req.user);
    res.status(200).json({
      success: true,
      message: 'Request deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const updateRequestStatus = async (req, res, next) => {
  try {
    const data = await requestsService.updateStatus(req.params.id, req.body.status, req.user);
    res.status(200).json({
      success: true,
      message: 'Request status updated successfully',
      data
    });
  } catch (error) {
    next(error);
  }
};

export const createOffer = async (req, res, next) => {
  try {
    const data = await requestsService.createOffer(req.params.id, req.body, req.user);
    res.status(201).json({
      success: true,
      message: 'Offer created successfully',
      data
    });
  } catch (error) {
    next(error);
  }
};

export const updateOfferStatus = async (req, res, next) => {
  try {
    const data = await requestsService.updateOfferStatus(req.params.offerId, req.body.status, req.user);
    res.status(200).json({
      success: true,
      message: 'Offer status updated successfully',
      data
    });
  } catch (error) {
    next(error);
  }
};

export default {
  getRequests,
  getMyRequests,
  createRequest,
  getRequestById,
  updateRequest,
  deleteRequest,
  updateRequestStatus,
  createOffer,
  updateOfferStatus
};