import prisma from '../src/config/prisma.js';
import bcrypt from 'bcrypt';

const DEMO_PASSWORD = 'P@ssword123';

const seedAccounts = [
  {
    name: 'Lumos Admin',
    email: 'admin@lumos.org',
    role: 'admin',
    phone: '+20 100 000 0001',
    region: 'Cairo, Egypt'
  },
  {
    name: 'Lumos Member',
    email: 'member@lumos.org',
    role: 'user',
    phone: '+20 100 000 0002',
    region: 'Benha, Egypt'
  },
  {
    name: 'Lumos Donor',
    email: 'donor@lumos.org',
    role: 'user',
    phone: '+20 100 000 0003',
    region: 'Giza, Egypt'
  }
];

const campaigns = [
  {
    title: 'Winter Clothes for Families',
    category: 'Clothing',
    summary: 'Warm clothes and blankets for local families.',
    region: 'Cairo, Egypt',
    description: 'Help families prepare for winter by providing warm clothes, blankets, and essential winter items.',
    goalAmount: 20000,
    raisedAmount: 15600,
    status: 'active',
    startDate: new Date('2026-11-01T00:00:00.000Z'),
    endDate: new Date('2027-02-28T00:00:00.000Z')
  },
  {
    title: 'Medical Supplies for Clinics',
    category: 'Health',
    summary: 'Essential supplies for rural clinics.',
    region: 'Rural Egypt',
    description: 'Help rural clinics obtain essential medical supplies needed to provide better healthcare services.',
    goalAmount: 18000,
    raisedAmount: 8200,
    status: 'active'
  },
  {
    title: 'School Supplies for Children',
    category: 'Education',
    summary: 'Learning supplies for children.',
    region: 'Egypt',
    description: 'Support children education by helping provide the school supplies they need to learn and grow.',
    goalAmount: 20000,
    raisedAmount: 12400,
    status: 'active'
  },
  {
    title: 'Food Packages for Families',
    category: 'Food',
    summary: 'Monthly food packages for families.',
    region: 'Egypt',
    description: 'Help families access essential food supplies and meet their everyday nutritional needs.',
    goalAmount: 16000,
    raisedAmount: 4800,
    status: 'pending_review'
  },
  {
    title: 'Clean Water Initiative',
    category: 'Community',
    summary: 'Improve access to clean water.',
    region: 'Egypt',
    description: 'Help communities gain better access to clean water and improve everyday living conditions.',
    goalAmount: 10000,
    raisedAmount: 5400,
    status: 'completed'
  },
  {
    title: 'Healthcare for Children',
    category: 'Health',
    summary: 'Specialized care for children.',
    region: 'Egypt',
    description: 'Support children healthcare by helping provide access to specialized treatment and medical care.',
    goalAmount: 17000,
    raisedAmount: 10000,
    status: 'rejected'
  },
  {
    title: 'Community Garden Proposal',
    category: 'Community',
    summary: 'A new neighborhood garden project.',
    region: 'Benha, Egypt',
    description: 'Create a shared garden where neighbors can grow fresh food and learn sustainable gardening together.',
    goalAmount: 8000,
    raisedAmount: 0,
    status: 'draft'
  }
];

const volunteerOpportunities = [
  {
    title: 'Teach Children English',
    category: 'Education',
    opportunityType: 'on_site',
    location: 'Cairo, Egypt',
    description: 'Help children improve their English language skills through interactive lessons and educational activities.',
    startDate: '2027-01-10',
    endDate: '2027-03-10',
    spotsTotal: 15,
    status: 'open'
  },
  {
    title: 'Food Distribution Support',
    category: 'Community',
    opportunityType: 'on_site',
    location: 'Giza, Egypt',
    description: 'Assist the organization team in preparing and distributing food packages to families in need.',
    startDate: '2027-01-15',
    endDate: '2027-01-15',
    spotsTotal: 20,
    status: 'open'
  },
  {
    title: 'Medical Camp Assistance',
    category: 'Health',
    opportunityType: 'hybrid',
    location: 'Alexandria, Egypt',
    description: 'Support medical camps by helping visitors, organizing registration, and assisting the medical team.',
    startDate: '2027-01-20',
    endDate: '2027-01-20',
    spotsTotal: 12,
    status: 'open'
  },
  {
    title: 'Remote Campaign Design',
    category: 'Community',
    opportunityType: 'remote',
    location: null,
    description: 'Create accessible campaign materials and help the team share community initiatives online.',
    startDate: '2027-02-01',
    endDate: '2027-03-01',
    spotsTotal: 8,
    status: 'paused'
  },
  {
    title: 'School Supplies Sorting',
    category: 'Education',
    opportunityType: 'on_site',
    location: 'Benha, Egypt',
    description: 'Sort and prepare school supplies for children before the next community distribution.',
    startDate: '2027-02-05',
    endDate: '2027-02-05',
    spotsTotal: 15,
    status: 'closed'
  }
];

const helpRequests = [
  {
    title: 'School Supplies for Two Children',
    category: 'Education',
    region: 'Benha, Egypt',
    description: 'A family needs school bags, notebooks, and stationery for two children.',
    urgency: 'high',
    status: 'approved',
    contactPhone: '+20 100 000 0012',
    ownerEmail: 'member@lumos.org'
  },
  {
    title: 'Monthly Food Assistance',
    category: 'Food',
    region: 'Giza, Egypt',
    description: 'A family needs monthly food supplies and essential groceries.',
    urgency: 'critical',
    status: 'in_progress',
    contactPhone: '+20 100 000 0013',
    ownerEmail: 'member@lumos.org'
  },
  {
    title: 'Medical Support for an Elder',
    category: 'Healthcare',
    region: 'Cairo, Egypt',
    description: 'An older resident needs assistance covering prescribed medicine and transport to appointments.',
    urgency: 'high',
    status: 'pending',
    contactPhone: '+20 100 000 0014',
    ownerEmail: 'donor@lumos.org'
  },
  {
    title: 'Warm Clothes for Children',
    category: 'Clothing',
    region: 'Benha, Egypt',
    description: 'Children need warm clothes and winter jackets in good condition.',
    urgency: 'medium',
    status: 'completed',
    contactPhone: '+20 100 000 0015',
    ownerEmail: 'member@lumos.org'
  },
  {
    title: 'Roof Repair Materials',
    category: 'Housing',
    region: 'Giza, Egypt',
    description: 'A household needs basic materials to repair a leak before the rainy season.',
    urgency: 'low',
    status: 'rejected',
    contactPhone: '+20 100 000 0016',
    ownerEmail: 'donor@lumos.org'
  },
  {
    title: 'Transport to Medical Appointment',
    category: 'Healthcare',
    region: 'Cairo, Egypt',
    description: 'A resident needs transport to an upcoming hospital appointment.',
    urgency: 'medium',
    status: 'cancelled',
    contactPhone: '+20 100 000 0017',
    ownerEmail: 'member@lumos.org'
  }
];

const donations = [
  {
    seedKey: 'money-winter-drive',
    userEmail: 'donor@lumos.org',
    campaignTitle: 'Winter Clothes for Families',
    donationType: 'money',
    amount: 750,
    paymentMethod: 'card',
    paymentStatus: 'verified',
    status: 'completed',
    notes: 'Demo seed: money-winter-drive'
  },
  {
    seedKey: 'clothes-winter-drive',
    userEmail: 'member@lumos.org',
    campaignTitle: 'Winter Clothes for Families',
    donationType: 'clothes',
    itemCategory: 'Winter coats',
    quantity: 12,
    pickupAddress: 'Benha Community Center, Benha, Egypt',
    paymentStatus: 'pending',
    status: 'approved',
    notes: 'Demo seed: clothes-winter-drive'
  },
  {
    seedKey: 'items-school-drive',
    userEmail: 'donor@lumos.org',
    campaignTitle: 'School Supplies for Children',
    donationType: 'items',
    itemCategory: 'Notebooks and pencils',
    quantity: 40,
    pickupAddress: 'Lumos Office, Cairo, Egypt',
    paymentStatus: 'pending',
    status: 'collected',
    notes: 'Demo seed: items-school-drive'
  },
  {
    seedKey: 'money-medical-drive',
    userEmail: 'member@lumos.org',
    campaignTitle: 'Medical Supplies for Clinics',
    donationType: 'money',
    amount: 300,
    paymentMethod: 'wallet',
    paymentStatus: 'failed',
    status: 'rejected',
    notes: 'Demo seed: money-medical-drive'
  },
  {
    seedKey: 'money-water-drive',
    userEmail: 'donor@lumos.org',
    campaignTitle: null,
    donationType: 'money',
    amount: 500,
    paymentMethod: 'bank_transfer',
    paymentStatus: 'refunded',
    status: 'rejected',
    notes: 'Demo seed: money-water-drive'
  },
  {
    seedKey: 'items-pending',
    userEmail: 'member@lumos.org',
    campaignTitle: null,
    donationType: 'items',
    itemCategory: 'Children books',
    quantity: 8,
    paymentStatus: 'pending',
    status: 'pending',
    notes: 'Demo seed: items-pending'
  }
];

const requestOffers = [
  { requestTitle: 'School Supplies for Two Children', userEmail: 'donor@lumos.org', status: 'accepted', message: 'I can provide the bags and stationery this week.' },
  { requestTitle: 'Monthly Food Assistance', userEmail: 'donor@lumos.org', status: 'pending', message: 'I can contribute a food package.' },
  { requestTitle: 'Medical Support for an Elder', userEmail: 'member@lumos.org', status: 'declined', message: 'I am unable to help with this request right now.' }
];

const volunteerApplications = [
  { opportunityTitle: 'Teach Children English', userEmail: 'member@lumos.org', status: 'accepted', phone: '+20 100 000 0002', notes: 'Available on weekends and experienced with tutoring.' },
  { opportunityTitle: 'Food Distribution Support', userEmail: 'donor@lumos.org', status: 'pending', phone: '+20 100 000 0003', notes: 'Can help with packing and local deliveries.' },
  { opportunityTitle: 'Medical Camp Assistance', userEmail: 'member@lumos.org', status: 'rejected', phone: '+20 100 000 0002', notes: 'Interested in helping at future health events.' },
  { opportunityTitle: 'Remote Campaign Design', userEmail: 'donor@lumos.org', status: 'pending', phone: '+20 100 000 0003', notes: 'Can help prepare digital campaign materials.' }
];

const notifications = [
  { userEmail: 'member@lumos.org', title: 'Request approved', message: 'Your school supplies request has been approved.', type: 'request', isRead: false },
  { userEmail: 'member@lumos.org', title: 'Volunteer application accepted', message: 'Your application to Teach Children English was accepted.', type: 'volunteer', isRead: true },
  { userEmail: 'donor@lumos.org', title: 'Donation received', message: 'Your winter campaign donation has been recorded.', type: 'donation', isRead: false },
  { userEmail: 'donor@lumos.org', title: 'Welcome to Lumos', message: 'Thank you for joining the Lumos community.', type: 'system', isRead: true }
];

const asDate = (value) => new Date(`${value}T00:00:00.000Z`);

const upsertByMatch = async (modelName, where, data) => {
  const model = prisma[modelName];
  const existing = await model.findFirst({ where });
  if (existing) return model.update({ where: { id: existing.id }, data });
  return model.create({ data });
};

const seed = async () => {
  const usersByEmail = {};
  for (const account of seedAccounts) {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    usersByEmail[account.email] = await prisma.user.upsert({
      where: { email: account.email },
      update: { ...account, passwordHash, isActive: true },
      create: { ...account, passwordHash, isActive: true }
    });
  }

  const campaignsByTitle = {};
  for (const campaign of campaigns) {
    campaignsByTitle[campaign.title] = await upsertByMatch(
      'campaign',
      { title: campaign.title },
      { ...campaign, createdBy: usersByEmail['admin@lumos.org'].id }
    );
  }

  const opportunitiesByTitle = {};
  for (const opportunity of volunteerOpportunities) {
    opportunitiesByTitle[opportunity.title] = await upsertByMatch(
      'volunteerOpportunity',
      { title: opportunity.title },
      {
        ...opportunity,
        startDate: asDate(opportunity.startDate),
        endDate: opportunity.endDate ? asDate(opportunity.endDate) : null,
        createdBy: usersByEmail['admin@lumos.org'].id
      }
    );
  }

  const requestsByTitle = {};
  for (const request of helpRequests) {
    const { ownerEmail, ...data } = request;
    const userId = usersByEmail[ownerEmail].id;
    requestsByTitle[request.title] = await upsertByMatch(
      'helpRequest',
      { title: request.title, userId },
      { ...data, userId }
    );
  }

  for (const donation of donations) {
    const { seedKey, userEmail, campaignTitle, ...data } = donation;
    const marker = `Demo seed: ${seedKey}`;
    const userId = usersByEmail[userEmail].id;
    const campaign = campaignTitle ? campaignsByTitle[campaignTitle] : null;
    await upsertByMatch('donation', { notes: marker }, {
      ...data,
      notes: marker,
      userId,
      campaignId: campaign?.id ?? null,
      amount: data.amount ?? null,
      paymentMethod: data.paymentMethod ?? null,
      itemCategory: data.itemCategory ?? null,
      quantity: data.quantity ?? null,
      pickupAddress: data.pickupAddress ?? null
    });
  }

  for (const offer of requestOffers) {
    const request = requestsByTitle[offer.requestTitle];
    const user = usersByEmail[offer.userEmail];
    await prisma.helpRequestOffer.upsert({
      where: { requestId_userId: { requestId: request.id, userId: user.id } },
      update: { status: offer.status, message: offer.message },
      create: { requestId: request.id, userId: user.id, status: offer.status, message: offer.message }
    });
  }

  for (const application of volunteerApplications) {
    const opportunity = opportunitiesByTitle[application.opportunityTitle];
    const user = usersByEmail[application.userEmail];
    await prisma.volunteerApplication.upsert({
      where: { opportunityId_userId: { opportunityId: opportunity.id, userId: user.id } },
      update: { status: application.status, phone: application.phone, notes: application.notes },
      create: {
        opportunityId: opportunity.id,
        userId: user.id,
        status: application.status,
        phone: application.phone,
        notes: application.notes
      }
    });
  }

  for (const notification of notifications) {
    const userId = usersByEmail[notification.userEmail].id;
    await upsertByMatch(
      'notification',
      { userId, title: notification.title, message: notification.message },
      { ...notification, userId }
    );
  }

  console.log('Database seeding completed successfully.');
  console.log('Revoked tokens are intentionally not seeded.');
};

seed()
  .catch((error) => {
    console.error('Seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
