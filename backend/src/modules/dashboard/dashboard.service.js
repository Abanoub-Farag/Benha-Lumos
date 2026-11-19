
import prisma from '../../config/prisma.js';

export const getUserDashboardData = async (userId) => {
  const [
    totalDonations,
    pendingDonations,
    totalHelpRequests,
    completedHelpRequests,
    totalVolunteerApplications,
    unreadNotifications,
    ongoingCampaigns,
    recentDonations,
    recentHelpRequests,
    recentVolunteerApplications,
  ] = await Promise.all([
    prisma.donation.count({ where: { userId } }),
    prisma.donation.count({ where: { userId, status: 'pending' } }),
    prisma.helpRequest.count({ where: { userId } }),
    prisma.helpRequest.count({ where: { userId, status: 'completed' } }),
    prisma.volunteerApplication.count({ where: { userId } }),
    prisma.notification.count({ where: { userId, isRead: false } }),

    prisma.campaign.count({
      where: {
        status: 'active',
        donations: {
          some: { userId, paymentStatus: 'verified' },
        },
      },
    }),

    prisma.donation.findMany({
      where: { userId },
      select: { id: true, donationType: true, status: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),

    prisma.helpRequest.findMany({
      where: { userId },
      select: { id: true, title: true, status: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),

    prisma.volunteerApplication.findMany({
      where: { userId },
      select: {
        id: true,
        status: true,
        appliedAt: true,
        opportunity: { select: { title: true } },
      },
      orderBy: { appliedAt: 'desc' },
      take: 5,
    }),
  ]);

  const recentActivities = [
    ...recentDonations.map((item) => ({
      id: `donation-${item.id}`,
      type: 'donation',
      title: `Donation: ${item.donationType}`,
      status: item.status,
      date: item.createdAt,
    })),

    ...recentHelpRequests.map((item) => ({
      id: `request-${item.id}`,
      type: 'help_request',
      title: item.title,
      status: item.status,
      date: item.createdAt,
    })),

    ...recentVolunteerApplications.map((item) => ({
      id: `volunteer-${item.id}`,
      type: 'volunteer',
      title: item.opportunity.title,
      status: item.status,
      date: item.appliedAt,
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  return {
    donations: {
      total: totalDonations,
      pending: pendingDonations,
    },
    helpRequests: {
      total: totalHelpRequests,
      completed: completedHelpRequests,
    },
    volunteerApplications: totalVolunteerApplications,
    unreadNotifications,
    ongoingCampaigns,
    recentActivities,
  };
};
export const getAdminDashboardData = async () => {
  const [
    pendingRequests,
    totalUsers,
    donationsTotal,
    activeCampaigns,
    pendingRequestsList,
    recentDonations,
    recentHelpRequests,
    recentVolunteerApplications,
  ] = await Promise.all([
    prisma.helpRequest.count({
      where: { status: 'pending' },
    }),

    prisma.user.count(),

    prisma.donation.aggregate({
      where: { paymentStatus: 'verified' },
      _sum: { amount: true },
    }),

    prisma.campaign.findMany({
      where: { status: 'active' },
      select: {
        id: true,
        title: true,
        goalAmount: true,
        raisedAmount: true,
      },
      orderBy: { createdAt: 'desc' },
    }),

    prisma.helpRequest.findMany({
      where: { status: 'pending' },
      select: {
        id: true,
        title: true,
        category: true,
        region: true,
        createdAt: true,
        status: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),

    prisma.donation.findMany({
      select: {
        id: true,
        donationType: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),

    prisma.helpRequest.findMany({
      select: {
        id: true,
        title: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),

    prisma.volunteerApplication.findMany({
      select: {
        id: true,
        status: true,
        appliedAt: true,
        opportunity: { select: { title: true } },
      },
      orderBy: { appliedAt: 'desc' },
      take: 5,
    }),
  ]);

  const recentActivity = [
    ...recentDonations.map((item) => ({
      id: `donation-${item.id}`,
      type: 'donation',
      title: `Donation: ${item.donationType}`,
      status: item.status,
      date: item.createdAt,
    })),

    ...recentHelpRequests.map((item) => ({
      id: `request-${item.id}`,
      type: 'help_request',
      title: item.title,
      status: item.status,
      date: item.createdAt,
    })),

    ...recentVolunteerApplications.map((item) => ({
      id: `volunteer-${item.id}`,
      type: 'volunteer',
      title: item.opportunity.title,
      status: item.status,
      date: item.appliedAt,
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  return {
    stats: {
      pendingRequests,
      totalUsers,
      totalDonations: Number(donationsTotal._sum.amount || 0),
      activeCampaigns: activeCampaigns.length,
    },

    pendingRequestsList,

    campaignProgress: activeCampaigns.map((campaign) => ({
      id: campaign.id,
      title: campaign.title,
      percentage:
        Number(campaign.goalAmount) > 0
          ? Math.round(
              (Number(campaign.raisedAmount) /
                Number(campaign.goalAmount)) * 100
            )
          : 0,
    })),

    recentActivity,
  };
};

export default {
  getUserDashboardData,
  getAdminDashboardData,
};
