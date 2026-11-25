import * as donationsService from './donations.service.js';

// Handle donation errors
const handleError = (error, res, next) => {
 if (
  typeof error.message === 'string' &&
  (
    error.message.startsWith('Invalid') ||
    error.message.includes('must be a positive') ||
    error.message.includes('is required') ||
    error.message === 'Campaign not found' ||
    error.message === 'Campaign is not active'
  )
) {
  return res.status(
    error.message === 'Campaign not found' ? 404 : 400
  ).json({
    success: false,
    message: error.message
  });
}

  if (error.code === 'P2025') {
    return res.status(404).json({
      success: false,
      message: 'Donation not found'
    });
  }

  next(error);
};

// Get all donations
export const getDonations = async (req, res, next) => {
  try {
    const filters = req.user.role === 'admin'
      ? req.query
      : { ...req.query, userId: req.user.id };
    const donations = await donationsService.getAllDonations(filters);

    res.status(200).json({
      success: true,
      message: 'Donations retrieved successfully',
      data: donations
    });

  } catch (error) {
    console.error('DONATIONS ERROR:', error);
    console.error('ERROR CODE:', error.code);
    console.error('ERROR META:', error.meta);

    handleError(error, res, next);
  }
};

// Create a new donation
export const createDonation = async (req, res, next) => {
  try {
    const donation = await donationsService.createNewDonation({
      ...req.body,
      userId: req.user.id
    });

    res.status(201).json({
      success: true,
      message: 'Donation created successfully',
      data: donation
    });

  } catch (error) {
    handleError(error, res, next);
  }
};

// Get donation by ID
export const getDonationById = async (req, res, next) => {
  try {
    const donation = await donationsService.findDonationById(req.params.id);

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: 'Donation not found'
      });
    }

    if (req.user.role !== 'admin' && donation.userId !== req.user.id) {
      return res.status(404).json({ success: false, message: 'Donation not found' });
    }

    res.status(200).json({
      success: true,
      message: 'Donation retrieved successfully',
      data: donation
    });

  } catch (error) {
    handleError(error, res, next);
  }
};

// Update donation status
export const updateDonationStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    const donation = await donationsService.updateStatus(
      req.params.id,
      status
    );

    res.status(200).json({
      success: true,
      message: 'Donation status updated successfully',
      data: donation
    });

  } catch (error) {
    handleError(error, res, next);
  }
};

export default {
  getDonations,
  createDonation,
  getDonationById,
  updateDonationStatus
};
