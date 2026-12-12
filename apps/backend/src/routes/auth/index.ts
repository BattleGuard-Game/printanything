import { Hono } from 'hono';
import type { AppEnv } from '../../types';
import { z } from 'zod';
import { generateOtp } from '../../lib/utils';
import { sendOtpEmail } from '../../lib/resend';
import { validateShop } from '../../middleware/auth';

// Schema definitions
const requestOtpSchema = z.object({
  email: z.string().email(),
});

const verifyOtpSchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6).regex(/^\d{6}$/),
});

const authRoutes = new Hono<AppEnv>();

// POST /:shopSlug/api/auth/request-otp
authRoutes.post('/request-otp', validateShop, async (c) => {
  const shop = c.get('shop')!;
  const body = await c.req.json();
  
  const result = requestOtpSchema.safeParse(body);
  if (!result.success) {
    return c.json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid email address',
        details: result.error.errors,
      },
    }, 400);
  }
  
  const { email } = result.data;
  const db = c.env?.PRINT_DB;
  
  // Generate OTP
  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  
  // Store OTP in database
  await db?.prepare(`
    INSERT INTO otps (id, email, code, purpose, expires_at, created_at)
    VALUES (?, ?, ?, 'login', ?, ?)
  `).bind(
    crypto.randomUUID(),
    email,
    otp,
    expiresAt,
    new Date().toISOString()
  ).run();
  
  // Send OTP email
  const emailResult = await sendOtpEmail(email, otp, shop.name);
  
  if (!emailResult.success) {
    return c.json({
      success: false,
      error: {
        code: 'EMAIL_SEND_ERROR',
        message: 'Failed to send verification email',
        details: emailResult.error || 'Unknown error',
      },
    }, 500);
  }
  
  return c.json({
    success: true,
    data: {
      message: 'Verification code sent to your email',
      email,
      shop: {
        id: shop.id,
        name: shop.name,
      },
    },
  });
});

// PUT /:shopSlug/api/auth/resend-otp
authRoutes.put('/resend-otp', validateShop, async (c) => {
  const shop = c.get('shop')!;
  const body = await c.req.json();
  
  const result = requestOtpSchema.safeParse(body);
  if (!result.success) {
    return c.json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid email address',
      },
    }, 400);
  }
  
  const { email } = result.data;
  const db = c.env?.PRINT_DB;
  
  // Check if user exists for this shop
  const existingUser = await db?.prepare(`
    SELECT id FROM users 
    WHERE email = ? AND shop_id = ?
  `).bind(email, shop.id).first();
  
  if (!existingUser) {
    return c.json({
      success: false,
      error: {
        code: 'USER_NOT_FOUND',
        message: 'No account found for this email',
      },
    }, 404);
  }
  
  // Generate new OTP
  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  
  // Mark previous OTPs as used
  await db?.prepare(`
    UPDATE otps SET used = 1 WHERE email = ? AND purpose = 'login'
  `).bind(email).run();
  
  // Store new OTP
  await db?.prepare(`
    INSERT INTO otps (id, email, code, purpose, expires_at, created_at)
    VALUES (?, ?, ?, 'login', ?, ?)
  `).bind(
    crypto.randomUUID(),
    email,
    otp,
    expiresAt,
    new Date().toISOString()
  ).run();
  
  // Send new OTP email
  const emailResult = await sendOtpEmail(email, otp, shop.name);
  
  if (!emailResult.success) {
    return c.json({
      success: false,
      error: {
        code: 'EMAIL_SEND_ERROR',
        message: 'Failed to resend verification email',
      },
    }, 500);
  }
  
  return c.json({
    success: true,
    data: {
      message: 'Verification code resent to your email',
    },
  });
});

// POST /:shopSlug/api/auth/verify-otp
authRoutes.post('/verify-otp', validateShop, async (c) => {
  const shop = c.get('shop')!;
  const body = await c.req.json();
  
  const result = verifyOtpSchema.safeParse(body);
  if (!result.success) {
    return c.json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid email or OTP',
      },
    }, 400);
  }
  
  const { email, otp } = result.data;
  const db = c.env?.PRINT_DB;
  
  // Find user
  const user = await db?.prepare(`
    SELECT id, email_verified, otp_verified 
    FROM users 
    WHERE email = ? AND shop_id = ?
  `).bind(email, shop.id).first();
  
  if (!user) {
    return c.json({
      success: false,
      error: {
        code: 'USER_NOT_FOUND',
        message: 'User not found',
      },
    }, 404);
  }
  
  // Find valid OTP
  const otpRecord = await db?.prepare(`
    SELECT id, code, expires_at, used 
    FROM otps 
    WHERE email = ? AND purpose = 'login' AND used = 0
    ORDER BY created_at DESC 
    LIMIT 1
  `).bind(email).first();
  
  if (!otpRecord || otpRecord.code !== otp) {
    return c.json({
      success: false,
      error: {
        code: 'INVALID_OTP',
        message: 'Invalid or expired verification code',
      },
    }, 401);
  }
  
  // Check if OTP is expired
  if (new Date(otpRecord.expires_at as string) < new Date()) {
    return c.json({
      success: false,
      error: {
        code: 'OTP_EXPIRED',
        message: 'Verification code has expired',
      },
    }, 401);
  }
  
  // Mark OTP as used
  await db?.prepare(`
    UPDATE otps SET used = 1 WHERE id = ?
  `).bind(otpRecord.id).run();
  
  // Mark user as verified
  await db?.prepare(`
    UPDATE users SET email_verified = 1, otp_verified = 1, updated_at = ?
    WHERE id = ?
  `).bind(new Date().toISOString(), user.id).run();
  
  // Generate session token (in production, use Clerk JWT)
  const token = `session_${user.id}_${Date.now()}`;
  
  return c.json({
    success: true,
    data: {
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
      },
      shop: {
        id: shop.id,
        name: shop.name,
      },
    },
  });
});

export default authRoutes;