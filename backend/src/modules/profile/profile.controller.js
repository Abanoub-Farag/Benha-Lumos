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
    const preferences = await profileService.updateNotificationPreferences(req.user.id, req.body);
    res.status(200).json({ success: true, message: 'Preferences updated successfully', data: preferences });
  } catch (error) {
    next(error);
  }
};

export default {
  getProfile,
  updateProfile,
  updatePreferences
};
