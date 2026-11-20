import { z } from 'zod';

// Register schema
export const registerSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters long'),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    name: z.string().optional(),
    role: z.string().optional()
  })
});

// Login schema
export const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string()
  })
});

// Refresh token schema
export const refreshAccessTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string()
  })
});

// Reset password schema
export const resetPasswordSchema = z.object({
  body: z.object({
    email: z.string().email()
  })
});

export default {
  registerSchema,
  loginSchema,
  refreshAccessTokenSchema,
  resetPasswordSchema
};
