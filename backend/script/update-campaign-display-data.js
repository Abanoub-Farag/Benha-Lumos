import prisma from '../src/config/prisma.js';

const campaigns = [
  {
    id: 1,
    category: 'Clothing',
    summary: 'Help 200 families stay warm this winter.',
    imageUrl: '../../images/photo-1488521787991-ed7bbaae773c.avif',
  },
  {
    id: 2,
    category: 'Medical',
    summary: 'Support rural clinics with essential medical supplies.',
    imageUrl: '../../images/63935c71333bf49b433a442364d2a635.jpg',
  },
  {
    id: 3,
    category: 'Education',
    summary: 'Provide school supplies for underprivileged children.',
    imageUrl: '../../images/32570ba08d550fd265997e1f2a04a131.jpg',
  },
  {
    id: 4,
    category: 'Food',
    summary: 'Help families with essential food supplies.',
    imageUrl: '../../images/3e93feb0777eb984125202906e922840.jpg',
  },
  {
    id: 5,
    category: 'Community',
    summary: 'Provide clean water for communities.',
    imageUrl: '../../images/2254ecd8e6633e3272216c5436744f14.jpg',
  },
  {
    id: 6,
    category: 'Medical',
    summary: 'Support specialized treatment for children.',
    imageUrl: '../../images/5c0cfce1ce978631ced2a5f9f8e82f1e.jpg',
  },
];

async function main() {
  for (const campaign of campaigns) {
    const { id, ...displayData } = campaign;

    await prisma.campaign.update({
      where: { id },
      data: displayData,
    });

    console.log(`Updated campaign ${id}`);
  }

  console.log('All campaign display data updated successfully.');
}

main()
  .catch((error) => {
    console.error('Failed to update campaigns:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });