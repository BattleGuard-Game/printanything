import { Hono } from 'hono';
import { z } from 'zod';
import { db } from '../../services/database';

const router = new Hono();

// Get single order
router.get('/', async (c) => {
  try {
    const orderId = c.req.param('id');
    const shopSlug = c.req.param('shopSlug') || c.req.path().split('/')[2];

    // Get shop
    const shops = await db.query<{ id: string }>(
      'SELECT id FROM shops WHERE slug = ?',
      [shopSlug]
    );

    if (shops.length === 0) {
      return c.json({
        success: false,
        error: {
          code: 'SHOP_NOT_FOUND',
          message: 'Shop not found'
        }
      }, 404);
    }

    const shopId = shops[0].id;

    const orders = await db.query(
      `SELECT o.*, p.payment_status, aj.agent_id, aj.status as agent_status 
       FROM orders o 
       LEFT JOIN payments p ON o.id = p.order_id 
       LEFT JOIN agent_health aj ON o.shop_id = aj.shop_id 
       WHERE o.id = ? AND o.shop_id = ?`,
      [orderId, shopId]
    );

    if (orders.length === 0) {
      return c.json({
        success: false,
        error: {
          code: 'ORDER_NOT_FOUND',
          message: 'Order not found'
        }
      }, 404);
    }

    return c.json({
      success: true,
      data: {
        order: orders[0]
      }
    });
  } catch (error) {
    console.error('Get order error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to fetch order'
      }
    }, 500);
  }
});

// Update order verification status
router.patch('/verify', async (c) => {
  try {
    const orderId = c.req.param('id');
    const shopSlug = c.req.param('shopSlug');

    const body = await c.req.json();
    const schema = z.object({
      verified: z.boolean()
    });

    const validated = schema.parse(body);

    const shop = await db.query<{ id: string }>(
      'SELECT id FROM shops WHERE slug = ?',
      [shopSlug]
    );

    if (shop.length === 0) {
      return c.json({
        success: false,
        error: { code: 'SHOP_NOT_FOUND', message: 'Shop not found' }
      }, 404);
    }

    await db.query(
      'UPDATE orders SET otp_verified = ? WHERE id = ? AND shop_id = ?',
      [validated.verified ? 1 : 0, orderId, shop[0].id]
    );

    return c.json({
      success: true,
      data: {
        message: `Order ${validated.verified ? 'verified' : 'unverified'} successfully`
      }
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return c.json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input',
          details: error.errors
        }
      }, 400);
    }

    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to update order'
      }
    }, 500);
  }
});

// Cancel order
router.post('/cancel', async (c) => {
  try {
    const orderId = c.req.param('id');
    const shopSlug = c.req.param('shopSlug');

    const body = await c.req.json();
    const schema = z.object({
      reason: z.string().optional()
    });

    const validated = schema.parse(body);

    const shop = await db.query<{ id: string }>(
      'SELECT id FROM shops WHERE slug = ?',
      [shopSlug]
    );

    if (shop.length === 0) {
      return c.json({
        success: false,
        error: { code: 'SHOP_NOT_FOUND', message: 'Shop not found' }
      }, 404);
    }

    await db.query(
      'UPDATE orders SET status = \'cancelled\', cancelled_reason = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND shop_id = ? AND status NOT IN (\'cancelled\', \'picked_up\')',
      [validated.reason || null, orderId, shop[0].id]
    );

    return c.json({
      success: true,
      data: {
        message: 'Order cancelled successfully'
      }
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return c.json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input',
          details: error.errors
        }
      }, 400);
    }

    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to cancel order'
      }
    }, 500);
  }
});

export default router;