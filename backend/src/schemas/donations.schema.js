import { z } from 'zod';

// Create donation schema
export const createDonationSchema = z.object({
  body: z.object({
    type: z.string(), // 'monetary' or 'physical'
    amount: z.number().positive().optional(),
    itemDescription: z.string().optional(),
    donorName: z.string().optional(),
    donorEmail: z.string().email().optional()
  })
});

// Update donation schema
export const updateDonationSchema = z.object({
  params: z.object({
    id: z.string().uuid().optional()
  }).or(z.object({
    id: z.number().int()
  })),
  body: z.object({
    type: z.string().optional(),
    amount: z.number().positive().optional(),
    itemDescription: z.string().optional(),
    status: z.string().optional()
  }).partial()
});

export default {
  createDonationSchema,
  updateDonationSchema
};
