import { Hono } from 'hono';
import type { AppEnv } from '../../types';
import { z } from 'zod';

const orderDetailRoutes = new Hono<AppEnv>();

const orderIdSchema = z.string().uuid();

/**
 * GET /:shopSlug/api/order/[id] - Get specific order
 */
orderDetailRoutes.get('/', async (c) => {
  const shop = c.get('shop')!;
  const db = c.env?.PRINT_DB;
  
  const orderId = c.req.param('id');
  
  // Validate order ID
  if (!orderIdSchema.safeParse(orderId).success) {
    return c.json({
      success: false,
      error: {
        code: 'INVALID_ID',
        message: 'Invalid order ID format',
      },
    }, 400);
  }
  
  // Get order
  const order = await db?.prepare(`
    SELECT id, shop_id, status, print_status, page_count, copies,
           color_mode, estimated_total, pickup_pin, customer_name,
           customer_phone, file_url, otp_verified, created_at, 
           updated_at, completed_at
    FROM orders 
    WHERE id = ? AND shop_id = ?
  `).bind(orderId, shop.id).first();
  
  if (!order) {
    return c.json({
      success: false,
      error: {
        code: 'ORDER_NOT_FOUND',
        message: 'Order not found',
      },
    }, 404);
  }
  
  // Get associated print job if exists
  const printJob = await db?.prepare(`
    SELECT id, order_id, agent_id, status, file_url, page_count, 
           copies, color_mode, assigned_at, started_at, completed_at,
           error_message, created_at, updated_at
    FROM print_jobs 
    WHERE order_id = ?
  `).bind(orderId).first();
  
  return c.json({
    success: true,
    data: {
      order: {
        ...order,
        printJob: printJob || null,
      },
    },
  });
});

/**
 * PUT /:shopSlug/api/order/[id]/cancel - Cancel order
 */
orderDetailRoutes.put('/cancel', async (c) => {
  const shop = c.get('shop')!;
  const db = c.env?.PRINT_DB;
  
  const orderId = c.req.param('id');
  
  // Validate order ID
  if (!orderIdSchema.safeParse(orderId).success) {
    return c.json({
      success: false,
      error: {
        code: 'INVALID_ID',
        message: 'Invalid order ID format',
      },
    }, 400);
  }
  
  // Get current order status
  const existingOrder = await db?.prepare(`
    SELECT id, status, print_status FROM orders 
    WHERE id = ? AND shop_id = ?
  `).bind(orderId, shop.id).first();
  
  if (!existingOrder) {
    return c.json({
      success: false,
      error: {
        code: 'ORDER_NOT_FOUND',
        message: 'Order not found',
      },
    }, 404);
  }
  
  // Check if order can be cancelled
  if (!(['pending', 'payment_pending', 'confirmed'] as string[]).includes((existingOrder?.status as string) || 'pending')) {
    return c.json({
      success: false,
      error: {
        code: 'CANNOT_CANCEL',
        message: 'Order cannot be cancelled at this stage',
      },
    }, 400);
  }
  
  // Update order status
  await db?.prepare(`
    UPDATE orders 
    SET status = 'cancelled', print_status = 'error', updated_at = ?
    WHERE id = ?
  `).bind(new Date().toISOString(), orderId).run();
  
  // Update associated print jobs
  await db?.prepare(`
    UPDATE print_jobs 
    SET status = 'error', error_message = 'Order cancelled', updated_at = ?
    WHERE order_id = ?
  `).bind(new Date().toISOString(), orderId).run();
  
  return c.json({
    success: true,
    data: {
      message: 'Order cancelled successfully',
      orderId,
      newStatus: 'cancelled',
    },
  });
});

export default orderDetailRoutes;