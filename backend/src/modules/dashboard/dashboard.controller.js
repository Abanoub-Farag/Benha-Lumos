import * as dashboardService from './dashboard.service.js';

export const getUserDashboard = async (req, res, next) => {
  try {
    // User dashboard controller stub
    res.status(200).json({ message: 'User dashboard endpoint stub' });
  } catch (error) {
    next(error);
  }
};

export const getAdminDashboard = async (req, res, next) => {
  try {
    // Admin dashboard controller stub
    res.status(200).json({ message: 'Admin dashboard endpoint stub' });
  } catch (error) {
    next(error);
  }
};

export default {
  getUserDashboard,
  getAdminDashboard
};
