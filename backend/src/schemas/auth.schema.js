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
    email: z.string().email().optional(),
    token: z.string().min(16).optional(),
    password: z.string().min(8).optional()
  }).superRefine((body, ctx) => {
    const isRequest = Boolean(body.email) && !body.token && !body.password;
    const isReset = Boolean(body.token) && Boolean(body.password) && !body.email;
    if (!isRequest && !isReset) ctx.addIssue({ code: 'custom', message: 'Provide an email to request a reset or a token and new password to complete it' });
    if (body.password && (!/[A-Z]/.test(body.password) || !/[a-z]/.test(body.password) || !/\d/.test(body.password))) {
      ctx.addIssue({ code: 'custom', message: 'Password must include an uppercase letter, a lowercase letter, and a number' });
    }
  })
});

export default {
  registerSchema,
  loginSchema,
  refreshAccessTokenSchema,
  resetPasswordSchema
};
