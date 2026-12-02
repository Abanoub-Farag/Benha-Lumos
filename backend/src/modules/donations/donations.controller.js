import * as donationsService from './donations.service.js';
import * as notificationsService from '../notifications/notifications.service.js';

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

    // Notify all admins about the new donation
    try {
      await notificationsService.notifyAdmins({
        title: 'New Donation',
        message: `A new donation has been submitted by ${donation.user?.name || 'a user'}.`,
        type: 'donation',
      });
    } catch (notificationError) {
      console.error('Failed to notify admins about donation:', notificationError);
    }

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
      return res.status(404).json({
        success: false,
        message: 'Donation not found'
      });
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
    // Only admins can update donation status
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const { status } = req.body;

    // Get the current donation before updating
    const existingDonation = await donationsService.findDonationById(
      req.params.id
    );

    if (!existingDonation) {
      return res.status(404).json({
        success: false,
        message: 'Donation not found'
      });
    }

    const donation = await donationsService.updateStatus(
      req.params.id,
      status
    );

    // Notify the owner only when the status actually changes
    if (existingDonation.status !== donation.status) {
      try {
        await notificationsService.createUserNotification({
          userId: donation.userId,
          title: 'Donation Status Updated',
          message: `Your donation status has been updated to ${donation.status}.`,
          type: 'donation',
        });
      } catch (notificationError) {
        console.error(
          'Failed to notify donation owner:',
          notificationError
        );
      }
    }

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