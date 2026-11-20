import * as profileService from './profile.service.js';

export const getProfile = async (req, res, next) => {
  try {
    const profile = await profileService.getUserProfile(req.user.id);
    res.status(200).json(profile);
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const updated = await profileService.updateUserProfile(req.user.id, req.body);
    res.status(200).json(updated);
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
