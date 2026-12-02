import prisma from "./src/config/prisma.js";

const users = await prisma.user.findMany({
  select: { id: true },
  take: 5
});

if (!users.length) {
  throw new Error("No users found in database.");
}

const requests = [
  {
    title: "School Supplies",
    category: "Education",
    region: "Cairo",
    description: "A family needs school bags, notebooks, and stationery for their children.",
    urgency: "high"
  },
  {
    title: "Food Assistance",
    category: "Food",
    region: "Giza",
    description: "A family needs monthly food supplies and essential groceries.",
    urgency: "critical"
  },
  {
    title: "Medical Support",
    category: "Healthcare",
    region: "Benha",
    description: "An elderly person needs assistance with medical expenses.",
    urgency: "high"
  },
  {
    title: "Winter Clothes",
    category: "Clothing",
    region: "Cairo",
    description: "Children need warm clothes and winter jackets.",
    urgency: "medium"
  },
  {
    title: "Home Repair",
    category: "Housing",
    region: "Giza",
    description: "A family needs help repairing a damaged roof.",
    urgency: "low"
  }
];

for (let i = 0; i < requests.length; i++) {
  await prisma.helpRequest.create({
    data: {
      ...requests[i],
      userId: users[i % users.length].id,
      status: "pending"
    }
  });
}

console.log("Successfully created 5 pending help requests.");

await prisma.$disconnect();
