import * as authService from './auth.service.js';

export const register = async (req, res, next) => {
  try {
    // Register controller stub
    res.status(201).json({ message: 'Register endpoint stub' });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    // Login controller stub
    res.status(200).json({ message: 'Login endpoint stub' });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    // Reset password controller stub
    res.status(200).json({ message: 'Reset password endpoint stub' });
  } catch (error) {
    next(error);
  }
};

export default {
  register,
  login,
  resetPassword
};
