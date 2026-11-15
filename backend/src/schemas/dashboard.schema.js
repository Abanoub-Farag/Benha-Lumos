import { z } from 'zod';

// Dashboard stats schema
export const dashboardStatsSchema = z.object({
  query: z.object({
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    type: z.string().optional() // 'user', 'admin'
  }).partial()
});

export default {
  dashboardStatsSchema
};
