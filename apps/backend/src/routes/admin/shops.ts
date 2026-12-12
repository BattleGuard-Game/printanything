import { Hono } from 'hono';
import type { AppEnv } from '../../types';
import { z } from 'zod';
import { generateId } from '../../lib/utils';

const shopsRoutes = new Hono<AppEnv>();

const shopCreateSchema = z.object({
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

const shopUpdateSchema = shopCreateSchema.partial();

// GET /_internal/shops - List all shops
shopsRoutes.get('/', async (c) => {
  const db = c.env?.PRINT_DB;
  
  const query = c.req.query();
  const page = parseInt(query.page as string) || 1;
  const limit = parseInt(query.limit as string) || 20;
  const search = query.search as string;
  const isActive = query.active === 'true' ? 1 : query.active === 'false' ? 0 : undefined;
  
  const offset = (page - 1) * limit;
  
  let sql = 'SELECT id, slug, name, logo_url, banner_url, address, phone, email, bw_price, color_price, is_online, is_active, created_at, updated_at FROM shops';
  const params: any[] = [];
  
  if (search || isActive !== undefined) {
    sql += ' WHERE';
    const conditions: string[] = [];
    
    if (search) {
      conditions.push('(name LIKE ? OR slug LIKE ? OR email LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    
    if (isActive !== undefined) {
      conditions.push('is_active = ?');
      params.push(isActive);
    }
    
    sql += ' ' + conditions.join(' AND ');
  }
  
  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);
  
  const shops = await db?.prepare(sql).bind(...params).all();
  
  // Get total count
  let countSql = 'SELECT COUNT(*) as count FROM shops';
  if (search || isActive !== undefined) {
    countSql += ' WHERE';
    const conditions: string[] = [];
    
    if (search) {
      conditions.push('(name LIKE ? OR slug LIKE ? OR email LIKE ?)');
    }
    
    if (isActive !== undefined) {
      conditions.push('is_active = ?');
    }
    
    countSql += ' ' + conditions.join(' AND ');
  }
  
  const countResult = await db?.prepare(countSql).bind(...params.slice(0, -2)).first();
  const total = (countResult?.count as number) || 0;
  const totalPages = Math.ceil(total / limit);
  
  return c.json({
    success: true,
    data: {
      shops: shops?.results || [],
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

// POST /_internal/shops - Create new shop
shopsRoutes.post('/', async (c) => {
  const db = c.env?.PRINT_DB;
  const body = await c.req.json();
  
  const result = shopCreateSchema.safeParse(body);
  if (!result.success) {
    return c.json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid shop data',
        details: result.error.errors,
      },
    }, 400);
  }
  
  const { name, slug, ...rest } = result.data;
  
  // Check if slug already exists
  const existingShop = await db?.prepare('SELECT id FROM shops WHERE slug = ?').bind(slug).first();
  if (existingShop) {
    return c.json({
      success: false,
      error: {
        code: 'SLUG_EXISTS',
        message: 'Shop slug already exists',
      },
    }, 409);
  }
  
  const shopId = generateId();
  const now = new Date().toISOString();
  
  await db?.prepare(`
    INSERT INTO shops (id, slug, name, logo_url, banner_url, address, phone, email, 
                       bw_price, color_price, is_online, is_active, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)
  `).bind(
    shopId,
    slug,
    name,
    rest.logoUrl || null,
    rest.bannerUrl || null,
    rest.address || null,
    rest.phone || null,
    rest.email || null,
    rest.bwPrice,
    rest.colorPrice,
    now,
    now
  ).run();
  
  return c.json({
    success: true,
    data: {
      shop: {
        id: shopId,
        slug,
        name,
        ...rest,
        isOnline: true,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
    },
  }, 201);
});

// GET /_internal/shops/[id] - Get specific shop
shopsRoutes.get('/:id', async (c) => {
  const db = c.env?.PRINT_DB;
  const shopId = c.req.param('id');
  
  const shop = await db?.prepare(`
    SELECT id, slug, name, logo_url, banner_url, address, phone, email,
           bw_price, color_price, razorpay_enabled, cash_enabled,
           is_online, is_active, created_at, updated_at
    FROM shops WHERE id = ?
  `).bind(shopId).first();
  
  if (!shop) {
    return c.json({
      success: false,
      error: {
        code: 'SHOP_NOT_FOUND',
        message: 'Shop not found',
      },
    }, 404);
  }
  
  // Get order count
  const orderCount = await db?.prepare('SELECT COUNT(*) as count FROM orders WHERE shop_id = ?').bind(shopId).first();
  
  // Get agent count
  const agentCount = await db?.prepare('SELECT COUNT(*) as count FROM agent_health WHERE shop_id = ?').bind(shopId).first();
  
  return c.json({
    success: true,
    data: {
      shop: {
        ...shop,
        stats: {
          orders: orderCount?.count || 0,
          agents: agentCount?.count || 0,
        },
      },
    },
  });
});

// PUT /_internal/shops/[id] - Update shop
shopsRoutes.put('/:id', async (c) => {
  const db = c.env?.PRINT_DB;
  const shopId = c.req.param('id');
  const body = await c.req.json();
  
  const result = shopUpdateSchema.safeParse(body);
  if (!result.success) {
    return c.json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid shop data',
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
  
  const setClause = updates.map(([key]) => `${key} = ?`).join(', ');
  const values = [...updates.map(([_, v]) => v), shopId, now];
  
  await db?.prepare(`
    UPDATE shops SET ${setClause}, updated_at = ? WHERE id = ?
  `).bind(...values).run();
  
  const updatedShop = await db?.prepare('SELECT * FROM shops WHERE id = ?').bind(shopId).first();
  
  return c.json({
    success: true,
    data: {
      message: 'Shop updated successfully',
      shop: updatedShop,
    },
  });
});

// DELETE /_internal/shops/[id] - Delete shop
shopsRoutes.delete('/:id', async (c) => {
  const db = c.env?.PRINT_DB;
  const shopId = c.req.param('id');
  
  await db?.prepare('UPDATE shops SET is_active = 0, updated_at = ? WHERE id = ?').bind(new Date().toISOString(), shopId).run();
  
  return c.json({
    success: true,
    data: {
      message: 'Shop deactivated successfully',
    },
  });
});

export default shopsRoutes;