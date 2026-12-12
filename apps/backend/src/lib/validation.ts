import { z } from 'zod';

// Common validation schemas
export const shopSlugSchema = z.string().min(1).max(50).regex(/^[a-z0-9-]+$/);

export const emailSchema = z.string().email();
export const phoneSchema = z.string().optional();

// OTP validation
export const otpSchema = z.string().length(6).regex(/^\d{6}$/);
export const otpRequestSchema = z.object({
  email: z.string().email(),
  shopId: z.string().uuid().optional(),
});

// Order validation
export const orderCreateSchema = z.object({
  pageCount: z.number().int().min(1).max(1000),
  copies: z.number().int().min(1).max(100).default(1),
  colorMode: z.enum(['bw', 'color']),
  customerName: z.string().min(1).max(100),
  customerPhone: z.string().optional(),
  fileUrl: z.string().url().optional(),
  pickupLocation: z.string().optional(),
});

export const orderIdSchema = z.string().uuid();

// Print job validation
export const printJobClaimSchema = z.object({
  agentId: z.string(),
  shopId: z.string().uuid(),
});

export const jobStatusUpdateSchema = z.object({
  errorMessage: z.string().optional(),
});

// Admin validation
export const shopCreateSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(50).regex(/^[a-z0-9-]+$/),
  logoUrl: z.string().url().optional(),
  bannerUrl: z.string().url().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  bwPrice: z.number().min(0).max(1000).default(2.0),
  colorPrice: z.number().min(0).max(1000).default(10.0),
});

export const userRoleSchema = z.enum(['SUPER_ADMIN', 'SHOP_OWNER']);

export const analyticsFilterSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  shopId: z.string().uuid().optional(),
});