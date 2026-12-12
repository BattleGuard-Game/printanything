import { Hono } from 'hono';
import type { AppEnv } from '../../types';
import { z } from 'zod';
import { generateId } from '../../lib/utils';

const orderRoutes = new Hono<AppEnv>();

// Schema for order creation
const orderCreateSchema = z.object({
  pageCount: z.number().int().min(1).max(1000),
  copies: z.number().int().min(1).max(100).default(1),
  colorMode: z.enum(['bw', 'color']),
  customerName: z.string().min(1).max(100),
  customerPhone: z.string().optional(),
  fileUrl: z.string().url().optional(),
  pickupLocation: z.string().optional(),
});

// Schema for pagination
const paginationSchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(20),
  status: z.enum([
    'pending', 'payment_pending', 'confirmed', 'printing', 
    'printed', 'ready', 'picked_up', 'cancelled'
  ]).optional(),
});

/**
 * GET /:shopSlug/api/order - Get orders
 */
orderRoutes.get('/', async (c) => {
  const shop = c.get('shop')!;
  const db = c.env?.PRINT_DB;
  
  const query = c.req.query();
  const page = parseInt(query.page as string) || 1;
  const limit = parseInt(query.limit as string) || 20;
  const status = query.status as string;
  
  const offset = (page - 1) * limit;
  
  let sql = `
    SELECT id, shop_id, status, print_status, page_count, copies, 
           color_mode, estimated_total, pickup_pin, customer_name, 
           customer_phone, created_at, updated_at
    FROM orders 
    WHERE shop_id = ?
  `;
  const params: any[] = [shop.id];
  
  if (status) {
    sql += ' AND status = ?';
    params.push(status);
  }
  
  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);
  
  const orders = await db?.prepare(sql).bind(...params).all();
  
  // Get total count
  const countResult = await db?.prepare(`
    SELECT COUNT(*) as count FROM orders WHERE shop_id = ? ${status ? 'AND status = ?' : ''}
  `).bind(status ? [...params.slice(0, 1), status] : [shop.id]).first();
  
  const total = (countResult?.count as number) || 0;
  const totalPages = Math.ceil(total / limit);
  
  return c.json({
    success: true,
    data: {
      orders: orders?.results || [],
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
 * POST /:shopSlug/api/order - Create new order
 */
orderRoutes.post('/', async (c) => {
  const shop = c.get('shop')!;
  const body = await c.req.json();
  const db = c.env?.PRINT_DB;
  
  // Validate input
  const result = orderCreateSchema.safeParse(body);
  if (!result.success) {
    return c.json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid order data',
        details: result.error.errors,
      },
    }, 400);
  }
  
  const {
    pageCount,
    copies,
    colorMode,
    customerName,
    customerPhone,
    fileUrl,
    pickupLocation,
  } = result.data;
  
  // Get shop pricing
  const shopInfo = await db?.prepare(`
    SELECT bw_price, color_price FROM shops WHERE id = ?
  `).bind(shop.id).first();
  
  if (!shopInfo) {
    return c.json({
      success: false,
      error: {
        code: 'SHOP_NOT_FOUND',
        message: 'Shop configuration not found',
      },
    }, 500);
  }
  
  const pricePerCopy = colorMode === 'color' ? (shopInfo.color_price as number) : (shopInfo.bw_price as number);
  const estimatedTotal = pageCount * copies * pricePerCopy;
  
  // Generate pickup pin (6-digit code)
  const pickupPin = Math.floor(100000 + Math.random() * 900000).toString();
  
  // Create order
  const orderId = generateId();
  const now = new Date().toISOString();
  
  await db?.prepare(`
    INSERT INTO orders (
      id, shop_id, page_count, copies, color_mode, 
      estimated_total, pickup_pin, customer_name, customer_phone,
      file_url, status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
  `).bind(
    orderId,
    shop.id,
    pageCount,
    copies,
    colorMode,
    estimatedTotal,
    pickupPin,
    customerName,
    customerPhone || null,
    fileUrl || null,
    now,
    now
  ).run();
  
  return c.json({
    success: true,
    data: {
      order: {
        id: orderId,
        shopId: shop.id,
        status: 'pending',
        pageCount,
        copies,
        colorMode,
        estimatedTotal,
        pickupPin,
        customerName,
        customerPhone,
        fileUrl,
        createdAt: now,
        updatedAt: now,
      },
    },
  }, 201);
});

export default orderRoutes;