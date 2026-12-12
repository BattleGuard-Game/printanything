import { Hono } from 'hono';
import type { AppEnv } from '../../types';
import { z } from 'zod';
import { generateId } from '../../lib/utils';

const usersRoutes = new Hono<AppEnv>();

const userCreateSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(100),
  role: z.enum(['SUPER_ADMIN', 'SHOP_OWNER']),
  shopId: z.string().uuid().optional(),
  phone: z.string().optional(),
});

const userUpdateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  role: z.enum(['SUPER_ADMIN', 'SHOP_OWNER']).optional(),
  shopId: z.string().uuid().optional(),
  phone: z.string().optional(),
  emailVerified: z.boolean().optional(),
  otpVerified: z.boolean().optional(),
});

/**
 * GET /_internal/users - List all users
 */
usersRoutes.get('/', async (c) => {
  const db = c.env?.PRINT_DB;
  const query = c.req.query();
  
  const page = parseInt(query.page as string) || 1;
  const limit = parseInt(query.limit as string) || 20;
  const role = query.role as string;
  const shopSlug = query.shop as string;
  
  const offset = (page - 1) * limit;
  
  let sql = `
    SELECT u.id, u.email, u.name, u.role, u.shop_id, u.phone, 
           u.email_verified, u.otp_verified, u.created_at, u.updated_at,
           s.slug as shop_slug, s.name as shop_name
    FROM users u
    LEFT JOIN shops s ON u.shop_id = s.id
  `;
  
  const params: any[] = [];
  const conditions: string[] = [];
  
  if (role) {
    conditions.push('u.role = ?');
    params.push(role);
  }
  
  if (shopSlug) {
    conditions.push('s.slug = ?');
    params.push(shopSlug);
  }
  
  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }
  
  sql += ' ORDER BY u.created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);
  
  const users = await db?.prepare(sql).bind(...params).all();
  
  // Get total count
  let countSql = `
    SELECT COUNT(*) as count FROM users u
    LEFT JOIN shops s ON u.shop_id = s.id
  `;
  
  if (conditions.length > 0) {
    countSql += ' WHERE ' + conditions.join(' AND ');
  }
  
  const countResult = await db?.prepare(countSql).bind(...params.slice(0, -2)).first();
  const total = (countResult?.count as number) || 0;
  const totalPages = Math.ceil(total / limit);
  
  return c.json({
    success: true,
    data: {
      users: users?.results || [],
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    },
  });
});

/**
 * POST /_internal/users - Create new user
 */
usersRoutes.post('/', async (c) => {
  const db = c.env?.PRINT_DB;
  const body = await c.req.json();
  
  const result = userCreateSchema.safeParse(body);
  if (!result.success) {
    return c.json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid user data',
        details: result.error.errors,
      },
    }, 400);
  }
  
  const { email, name, role, shopId, phone } = result.data;
  
  // Check if user already exists
  const existingUser = await db?.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (existingUser) {
    return c.json({
      success: false,
      error: {
        code: 'USER_EXISTS',
        message: 'User with this email already exists',
      },
    }, 409);
  }
  
  // Verify shop exists if provided
  if (role === 'SHOP_OWNER' && shopId) {
    const shop = await db?.prepare('SELECT id FROM shops WHERE id = ?').bind(shopId).first();
    if (!shop) {
      return c.json({
        success: false,
        error: {
          code: 'SHOP_NOT_FOUND',
          message: 'Shop not found',
        },
      }, 404);
    }
  }
  
  const userId = generateId();
  const now = new Date().toISOString();
  
  await db?.prepare(`
    INSERT INTO users (id, email, name, role, shop_id, phone, email_verified, otp_verified, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?, ?)
  `).bind(
    userId,
    email,
    name,
    role,
    shopId || null,
    phone || null,
    now,
    now
  ).run();
  
  return c.json({
    success: true,
    data: {
      user: {
        id: userId,
        email,
        name,
        role,
        shopId,
        phone,
        emailVerified: true,
        otpVerified: false,
        createdAt: now,
        updatedAt: now,
      },
    },
  }, 201);
});

/**
 * GET /_internal/users/[id] - Get specific user
 */
usersRoutes.get('/:id', async (c) => {
  const db = c.env?.PRINT_DB;
  const userId = c.req.param('id');
  
  const user = await db?.prepare(`
    SELECT u.id, u.email, u.name, u.role, u.shop_id, u.phone,
           u.email_verified, u.otp_verified, u.created_at, u.updated_at,
           s.slug as shop_slug, s.name as shop_name
    FROM users u
    LEFT JOIN shops s ON u.shop_id = s.id
    WHERE u.id = ?
  `).bind(userId).first();
  
  if (!user) {
    return c.json({
      success: false,
      error: {
        code: 'USER_NOT_FOUND',
        message: 'User not found',
      },
    }, 404);
  }
  
  // Get user's orders count
  const ordersCount = await db?.prepare('SELECT COUNT(*) as count FROM orders WHERE shop_id = ?').bind(user.shop_id).first();
  
  return c.json({
    success: true,
    data: {
      user: {
        ...user,
        stats: {
          orders: ordersCount?.count || 0,
        },
      },
    },
  });
});

/**
 * PUT /_internal/users/[id] - Update user
 */
usersRoutes.put('/:id', async (c) => {
  const db = c.env?.PRINT_DB;
  const userId = c.req.param('id');
  const body = await c.req.json();
  
  const result = userUpdateSchema.safeParse(body);
  if (!result.success) {
    return c.json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid user data',
        details: result.error.errors,
      },
    }, 400);
  }
  
  const now = new Date().toISOString();
  const updates = Object.entries(result.data).filter(([, v]) => v !== undefined);
  
  if (updates.length === 0) {
    return c.json({
      success: false,
      error: {
        code: 'NO_UPDATES',
        message: 'No fields to update',
      },
    }, 400);
  }
  
  // Handle shop_id -> shopId mapping
  const mappedUpdates = updates.map(([key, val]) => {
    if (key === 'shopId' && val !== undefined) {
      return ['shop_id', val];
    }
    if (key === 'emailVerified') {
      return ['email_verified', val ? 1 : 0];
    }
    if (key === 'otpVerified') {
      return ['otp_verified', val ? 1 : 0];
    }
    return [key, val];
  });
  
  // Convert snake_case to snake_case for DB columns
  const dbUpdates = mappedUpdates.map(([key, val]) => {
    let dbKey = key;
    if (key === 'shopId') dbKey = 'shop_id';
    if (key === 'emailVerified') dbKey = 'email_verified';
    if (key === 'otpVerified') dbKey = 'otp_verified';
    return [dbKey, val];
  });
  
  const setClause = dbUpdates.map(([key]) => `${key} = ?`).join(', ');
  const values = [...dbUpdates.map(([_, v]) => v), userId, now];
  
  await db?.prepare(`
    UPDATE users SET ${setClause}, updated_at = ? WHERE id = ?
  `).bind(...values).run();
  
  const updatedUser = await db?.prepare(`
    SELECT u.id, u.email, u.name, u.role, u.shop_id, u.phone,
           u.email_verified, u.otp_verified, u.created_at, u.updated_at,
           s.slug as shop_slug, s.name as shop_name
    FROM users u
    LEFT JOIN shops s ON u.shop_id = s.id
    WHERE u.id = ?
  `).bind(userId).first();
  
  return c.json({
    success: true,
    data: {
      message: 'User updated successfully',
      user: updatedUser,
    },
  });
});

/**
 * DELETE /_internal/users/[id] - Delete user
 */
usersRoutes.delete('/:id', async (c) => {
  const db = c.env?.PRINT_DB;
  const userId = c.req.param('id');
  
  // Check if user is a SUPER_ADMIN
  const user = await db?.prepare('SELECT role FROM users WHERE id = ?').bind(userId).first();
  if (!user) {
    return c.json({
      success: false,
      error: {
        code: 'USER_NOT_FOUND',
        message: 'User not found',
      },
    }, 404);
  }
  
  if (user.role === 'SUPER_ADMIN') {
    return c.json({
      success: false,
      error: {
        code: 'CANNOT_DELETE',
        message: 'Cannot delete super admin users',
      },
    }, 400);
  }
  
  await db?.prepare('DELETE FROM users WHERE id = ?').bind(userId).run();
  
  return c.json({
    success: true,
    data: {
      message: 'User deleted successfully',
    },
  });
});

export default usersRoutes;