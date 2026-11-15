import { z } from 'zod';

// Create volunteer opportunity schema
export const createVolunteerOpportunitySchema = z.object({
  body: z.object({
    title: z.string(),
    description: z.string(),
    location: z.string().optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    requiredSkills: z.array(z.string()).optional()
  })
});

// Update volunteer opportunity schema
export const updateVolunteerOpportunitySchema = z.object({
  params: z.object({
    id: z.string().uuid().optional()
  }).or(z.object({
    id: z.number().int()
  })),
  body: z.object({
    title: z.string().optional(),
    description: z.string().optional(),
    location: z.string().optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    requiredSkills: z.array(z.string()).optional()
  }).partial()
});

// Apply to volunteer schema
export const applyToVolunteerSchema = z.object({
  body: z.object({
    opportunityId: z.string().uuid(),
    motivation: z.string()
  })
});

export default {
  createVolunteerOpportunitySchema,
  updateVolunteerOpportunitySchema,
  applyToVolunteerSchema
};
