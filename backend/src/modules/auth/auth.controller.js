import * as authService from './auth.service.js';

export const register = async (req, res, next) => {
  try {
    const data = await authService.register(req.body);
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const data = await authService.login(req.body);
    res.status(200).json({
      success: true,
      message: 'Login successful',
      data
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    const token = req.token || (req.headers.authorization ? req.headers.authorization.split(' ')[1] : req.body?.token);
    await authService.logout(token);
    res.status(200).json({
      success: true,
      message: 'Logout successful'
    });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const data = await authService.resetPassword(req.body);
    res.status(200).json({
      success: true,
      message: 'Password reset instructions sent',
      data
    });
  } catch (error) {
    next(error);
  }
};

export default {
  register,
  login,
  logout,
  resetPassword
};
