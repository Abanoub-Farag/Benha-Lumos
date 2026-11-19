import { z } from 'zod';

// Update profile schema
export const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(100).optional(),
    phone: z.string().trim().max(20).optional(),
    region: z.string().trim().max(100).optional(),
  }).strict().refine(
    (data) => Object.keys(data).length > 0,
    { message: 'At least one field must be provided' }
  ),
});

export default {
  updateProfileSchema,
};
