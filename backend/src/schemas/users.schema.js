import { z } from 'zod';

// Create user schema
export const createUserSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(6),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    role: z.string().optional()
  })
});

// Update user schema
export const updateUserSchema = z.object({
  params: z.object({
    id: z.string().uuid().optional()
  }).or(z.object({
    id: z.number().int()
  })),
  body: z.object({
    email: z.string().email().optional(),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    role: z.string().optional(),
    isActive: z.boolean().optional()
  }).partial()
});

export default {
  createUserSchema,
  updateUserSchema
};
