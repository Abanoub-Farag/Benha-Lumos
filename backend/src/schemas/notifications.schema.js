import { z } from 'zod';

// Mark notification as read schema
export const markAsReadSchema = z.object({
  params: z.object({
    id: z.string().uuid().optional()
  }).or(z.object({
    id: z.number().int()
  }))
});

// Delete notification schema
export const deleteNotificationSchema = z.object({
  params: z.object({
    id: z.string().uuid().optional()
  }).or(z.object({
    id: z.number().int()
  }))
});

export default {
  markAsReadSchema,
  deleteNotificationSchema
};
