import * as dashboardService from './dashboard.service.js';

export const getUserDashboard = async (req, res, next) => {
  try {
    const dashboardData = await dashboardService.getUserDashboardData(
      req.user.id
    );

    res.status(200).json(dashboardData);
  } catch (error) {
    next(error);
  }
};

export const getAdminDashboard = async (req, res, next) => {
  try {
    const dashboardData = await dashboardService.getAdminDashboardData();
    res.status(200).json(dashboardData);
  } catch (error) {
    next(error);
  }
};

export default {
  getUserDashboard,
  getAdminDashboard
};
