import * as profileService from './profile.service.js';

export const getProfile = async (req, res, next) => {
  try {
    // Get profile controller stub
    res.status(200).json({ message: 'Get profile endpoint stub' });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    // Update profile controller stub
    res.status(200).json({ message: 'Update profile endpoint stub' });
  } catch (error) {
    next(error);
  }
};

export const updatePreferences = async (req, res, next) => {
  try {
    // Update preferences controller stub
    res.status(200).json({ message: 'Update preferences endpoint stub' });
  } catch (error) {
    next(error);
  }
};

export default {
  getProfile,
  updateProfile,
  updatePreferences
};
