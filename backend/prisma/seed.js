import prisma from '../src/config/prisma.js';
import bcrypt from 'bcrypt';

// ==========================================
// Campaigns
// ==========================================

const campaigns = [
  {
    title: 'Winter Clothes for Families',
    region: 'Cairo, Egypt',
    description: 'Help families prepare for winter by providing warm clothes, blankets, and essential winter items.',
    goalAmount: 20000,
    raisedAmount: 15600,
    status: 'active'
  },
  {
    title: 'Medical Supplies for Clinics',
    region: 'Rural Egypt',
    description: 'Help rural clinics obtain essential medical supplies needed to provide better healthcare services.',
    goalAmount: 18000,
    raisedAmount: 8200,
    status: 'active'
  },
  {
    title: 'School Supplies for Children',
    region: 'Egypt',
    description: 'Support children education by helping provide the school supplies they need to learn and grow.',
    goalAmount: 20000,
    raisedAmount: 12400,
    status: 'active'
  },
  {
    title: 'Food Packages for Families',
    region: 'Egypt',
    description: 'Help families access essential food supplies and meet their everyday nutritional needs.',
    goalAmount: 16000,
    raisedAmount: 4800,
    status: 'active'
  },
  {
    title: 'Clean Water Initiative',
    region: 'Egypt',
    description: 'Help communities gain better access to clean water and improve everyday living conditions.',
    goalAmount: 10000,
    raisedAmount: 5400,
    status: 'active'
  },
  {
    title: 'Healthcare for Children',
    region: 'Egypt',
    description: 'Support children healthcare by helping provide access to specialized treatment and medical care.',
    goalAmount: 17000,
    raisedAmount: 10000,
    status: 'active'
  }
];

// ==========================================
// Volunteer Opportunities
// ==========================================

const volunteerOpportunities = [
  {
    title: 'Teach Children English',
    category: 'Education',
    opportunityType: 'on_site',
    location: 'Cairo, Egypt',
    description: 'Help children improve their English language skills through interactive lessons and educational activities. Volunteers should have good communication and teamwork skills.',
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
    description: 'Assist the organization team in preparing and distributing food packages to families in need. Volunteers will help with logistics and teamwork.',
    startDate: '2027-01-15',
    endDate: '2027-01-15',
    spotsTotal: 20,
    status: 'open'
  },
  {
    title: 'Medical Camp Assistance',
    category: 'Health',
    opportunityType: 'on_site',
    location: 'Alexandria, Egypt',
    description: 'Support the organization of medical camps by helping visitors, organizing registration, and assisting the medical team with general activities.',
    startDate: '2027-01-20',
    endDate: '2027-01-20',
    spotsTotal: 12,
    status: 'open'
  },
  {
    title: 'Campaign Organization',
    category: 'Community',
    opportunityType: 'hybrid',
    location: 'Cairo, Egypt',
    description: 'Help organize community campaigns, coordinate volunteers, and support campaign planning and communication activities.',
    startDate: '2027-01-25',
    endDate: '2027-02-25',
    spotsTotal: 10,
    status: 'open'
  },
  {
    title: 'School Supplies Sorting',
    category: 'Education',
    opportunityType: 'on_site',
    location: 'Giza, Egypt',
    description: 'Help sort, organize, and prepare school supplies for children before distribution. Volunteers will assist with organization and logistics.',
    startDate: '2027-02-01',
    endDate: '2027-02-01',
    spotsTotal: 15,
    status: 'open'
  },
  {
    title: 'Winter Clothes Drive',
    category: 'Community',
    opportunityType: 'on_site',
    location: 'Cairo, Egypt',
    description: 'Help collect, sort, and organize winter clothes donations to support families during the winter season.',
    startDate: '2027-02-05',
    endDate: '2027-02-05',
    spotsTotal: 20,
    status: 'open'
  }
];

// ==========================================
// Seed Users
// ==========================================

const seedUsers = async () => {
  const users = [
    {
      name: 'Admin',
      email: 'admin@lumos.org',
      password: 'Admin1234!',
      role: 'admin',
      isActive: true
    },
    {
      name: 'Demo User',
      email: 'demo@lumos.org',
      password: 'Lumos1234',
      role: 'user',
      isActive: true
    }
  ];

  for (const user of users) {
    const existingUser = await prisma.user.findUnique({
      where: { email: user.email }
    });

    if (existingUser) {
      console.log(`User already exists: ${user.email}`);
      continue;
    }

    const passwordHash = await bcrypt.hash(user.password, 10);

    await prisma.user.create({
      data: {
        name: user.name,
        email: user.email,
        passwordHash,
        role: user.role,
        isActive: user.isActive
      }
    });

    console.log(`Created user: ${user.email} (${user.role})`);
  }
};

// ==========================================
// Seed Campaigns
// ==========================================

const seedCampaigns = async () => {
  for (const campaign of campaigns) {
    const existingCampaign = await prisma.campaign.findFirst({
      where: {
        title: campaign.title
      }
    });

    if (existingCampaign) {
      console.log(`Campaign already exists: ${campaign.title}`);
      continue;
    }

    await prisma.campaign.create({
      data: campaign
    });

    console.log(`Created campaign: ${campaign.title}`);
  }
};

// ==========================================
// Seed Volunteer Opportunities
// ==========================================

const seedVolunteerOpportunities = async () => {
  const admin = await prisma.user.findUnique({
    where: {
      email: 'admin@lumos.org'
    }
  });

  if (!admin) {
    throw new Error('Admin user not found. Cannot seed volunteer opportunities.');
  }

  for (const opportunity of volunteerOpportunities) {
    const existingOpportunity = await prisma.volunteerOpportunity.findFirst({
      where: {
        title: opportunity.title
      }
    });

    if (existingOpportunity) {
      console.log(`Opportunity already exists: ${opportunity.title}`);
      continue;
    }

    await prisma.volunteerOpportunity.create({
      data: {
        ...opportunity,
        startDate: new Date(`${opportunity.startDate}T00:00:00.000Z`),
        endDate: opportunity.endDate
          ? new Date(`${opportunity.endDate}T00:00:00.000Z`)
          : null,
        createdBy: admin.id
      }
    });

    console.log(`Created volunteer opportunity: ${opportunity.title}`);
  }
};

// ==========================================
// Main Seed
// ==========================================

const seed = async () => {
  await seedUsers();
  await seedCampaigns();
  await seedVolunteerOpportunities();

  console.log('Database seeding completed successfully.');
};

seed()
  .catch((error) => {
    console.error('Seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });