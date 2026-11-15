import { z } from 'zod';

// Create request schema
export const createRequestSchema = z.object({
  body: z.object({
    title: z.string(),
    description: z.string(),
    category: z.string().optional(),
    status: z.string().optional()
  })
});

// Update request schema
export const updateRequestSchema = z.object({
  params: z.object({
    id: z.string().uuid().optional()
  }).or(z.object({
    id: z.number().int()
  })),
  body: z.object({
    title: z.string().optional(),
    description: z.string().optional(),
    category: z.string().optional(),
    status: z.string().optional()
  }).partial()
});

export default {
  createRequestSchema,
  updateRequestSchema
};
