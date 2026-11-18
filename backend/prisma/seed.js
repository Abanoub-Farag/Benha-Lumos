import prisma from '../src/config/prisma.js';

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

const seedCampaigns = async () => {
  for (const campaign of campaigns) {
    const existingCampaign = await prisma.campaign.findFirst({
      where: {
        title: campaign.title
      }
    });

    if (existingCampaign) {
      console.log(`Already exists: ${campaign.title}`);
      continue;
    }

    await prisma.campaign.create({
      data: campaign
    });

    console.log(`Created: ${campaign.title}`);
  }
};

seedCampaigns()
  .catch((error) => {
    console.error('Campaign seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });