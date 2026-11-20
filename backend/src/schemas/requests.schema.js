import { z } from 'zod';

// Create request schema
export const createRequestSchema = z.object({
  body: z.object({
    userId: z.number().int().positive('User ID must be a positive integer'),
    title: z.string().min(1, 'Title is required').max(255, 'Title must not exceed 255 characters'),
    category: z.string().min(1, 'Category is required').max(100, 'Category must not exceed 100 characters'),
    region: z.string().min(1, 'Region is required').max(100, 'Region must not exceed 100 characters'),
    description: z.string().min(1, 'Description is required'),
    urgency: z.enum(['low', 'medium', 'high', 'critical']).optional().default('medium'),
    contactPhone: z.string().max(20, 'Contact phone must not exceed 20 characters').optional().nullable()
  })
});

// Update request schema
export const updateRequestSchema = z.object({
  params: z.object({
    id: z.string().or(z.number()).transform((val) => {
      const num = Number(val);
      if (!Number.isInteger(num) || num <= 0) {
        throw new Error('Invalid request ID');
      }
      return num;
    })
  }),
  body: z.object({
    title: z.string().min(1, 'Title cannot be empty').max(255, 'Title must not exceed 255 characters').optional(),
    category: z.string().min(1, 'Category cannot be empty').max(100, 'Category must not exceed 100 characters').optional(),
    region: z.string().min(1, 'Region cannot be empty').max(100, 'Region must not exceed 100 characters').optional(),
    description: z.string().min(1, 'Description cannot be empty').optional(),
    urgency: z.enum(['low', 'medium', 'high', 'critical']).optional(),
    contactPhone: z.string().max(20, 'Contact phone must not exceed 20 characters').optional().nullable()
  }).partial()
});

// Update request status schema
export const updateRequestStatusSchema = z.object({
  params: z.object({
    id: z.string().or(z.number()).transform((val) => {
      const num = Number(val);
      if (!Number.isInteger(num) || num <= 0) {
        throw new Error('Invalid request ID');
      }
      return num;
    })
  }),
  body: z.object({
    status: z.enum(['pending', 'approved', 'in_progress', 'completed', 'rejected', 'cancelled'], {
      errorMap: () => ({ message: 'Invalid request status' })
    })
  })
});

// Get request by ID schema
export const getRequestByIdSchema = z.object({
  params: z.object({
    id: z.string().or(z.number()).transform((val) => {
      const num = Number(val);
      if (!Number.isInteger(num) || num <= 0) {
        throw new Error('Invalid request ID');
      }
      return num;
    })
  })
});

// Delete request schema
export const deleteRequestSchema = z.object({
  params: z.object({
    id: z.string().or(z.number()).transform((val) => {
      const num = Number(val);
      if (!Number.isInteger(num) || num <= 0) {
        throw new Error('Invalid request ID');
      }
      return num;
    })
  })
});

export default {
  createRequestSchema,
  updateRequestSchema,
  updateRequestStatusSchema,
  getRequestByIdSchema,
  deleteRequestSchema
};
