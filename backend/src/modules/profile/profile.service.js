
import prisma from '../../config/prisma.js';


export const getUserProfile = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      phone: true,
      region: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }

 const [
  donationsCount,
  donationsAmount,
  supportedCampaigns,
  supportedRequests,
  volunteerApplications,
  recentDonations,
  recentRequests,
  recentVolunteerApplications,
] = await Promise.all([
  // Count approved or completed donations (money, clothes, and items).
  prisma.donation.count({
    where: {
      userId,
      status: { in: ['approved', 'completed'] },
    },
  }),

  // Sum confirmed money donations only.
  prisma.donation.aggregate({
    where: {
      userId,
      donationType: 'money',
      paymentStatus: 'verified',
    },
    _sum: { amount: true },
  }),

  // Count distinct campaigns with approved or completed donations.
  prisma.donation.groupBy({
    by: ['campaignId'],
    where: {
      userId,
      status: { in: ['approved', 'completed'] },
      campaignId: { not: null },
    },
  }),

  prisma.helpRequestOffer.count({
    where: {
      userId,
      status: 'accepted',
      request: { status: 'completed' },
    },
  }),

  prisma.volunteerApplication.count({
    where: { userId },
  }),

  prisma.donation.findMany({
    where: { userId },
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
    where: { userId },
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
    where: { userId },
    select: {
      id: true,
      status: true,
      appliedAt: true,
      opportunity: {
        select: { title: true },
      },
    },
    orderBy: { appliedAt: 'desc' },
    take: 5,
  }),
]);

  const preferenceRows = await prisma.$queryRaw`SELECT preferences FROM users WHERE id = ${userId}`;

  const recentActivity = [
    ...recentDonations.map((item) => ({
      id: `donation-${item.id}`,
      type: 'donation',
      title: `Donation: ${item.donationType}`,
      status: item.status,
      date: item.createdAt,
    })),
    ...recentRequests.map((item) => ({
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
    ...user,
    preferences: preferenceRows?.[0]?.preferences || {},
   stats: {
  totalDonations: Number(donationsAmount._sum.amount || 0),
  donationsCount,
  campaignsSupported: supportedCampaigns.length,
  requestsSupported: supportedRequests,
  volunteerActivities: volunteerApplications,
},
    recentActivity,
  };
};


export const updateUserProfile = async (userId, data) => {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!existing) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }

  return prisma.user.update({
    where: { id: userId },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.phone !== undefined && { phone: data.phone }),
      ...(data.region !== undefined && { region: data.region }),
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      phone: true,
      region: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });
};

export const updateNotificationPreferences = async (userId, preferences) => {
  const rows = await prisma.$queryRaw`SELECT preferences FROM users WHERE id = ${userId}`;
  if (!rows.length) { const error = new Error('User not found'); error.statusCode = 404; throw error; }
  const updatedPreferences = { ...(rows[0].preferences || {}), ...preferences };
  await prisma.$executeRaw`UPDATE users SET preferences = ${JSON.stringify(updatedPreferences)}::jsonb, updated_at = NOW() WHERE id = ${userId}`;
  return updatedPreferences;
};

export default {
  getUserProfile,
  updateUserProfile,
  updateNotificationPreferences,
};
