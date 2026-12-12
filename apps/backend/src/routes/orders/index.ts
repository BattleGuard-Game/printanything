import { Hono } from 'hono';
import { z } from 'zod';
import { db } from '../../services/database';
import { generatePickupPin, calculatePrice } from '../../lib/utils';

const router = new Hono();

// Create order
router.post('/', async (c) => {
  try {
    const body = await c.req.json();
    const shopSlug = c.req.param('shopSlug') || c.req.path().split('/')[1];
    
    const schema = z.object({
      file_url: z.string().url('Invalid file URL'),
      page_count: z.number().min(1, 'Page count must be at least 1'),
      copies: z.number().min(1, 'Copies must be at least 1').max(100, 'Maximum 100 copies'),
      color_mode: z.enum(['bw', 'color']),
      customer_name: z.string().min(1, 'Customer name required'),
      customer_phone: z.string().optional(),
      otp_verified: z.boolean().optional().default(false),
    });

    const validated = schema.parse(body);

    // Get shop
    const shops = await db.query<{ id: string; name: string; bw_price: number; color_price: number; phone: string }>(
      'SELECT id, name, bw_price, color_price, phone FROM shops WHERE slug = ? AND is_active = 1',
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

    const shop = shops[0];

    // Calculate price
    const pricePerPage = validated.color_mode === 'color' ? shop.color_price : shop.bw_price;
    const estimatedTotal = pricePerPage * validated.page_count * validated.copies;

    // Generate pickup PIN
    const pickupPin = generatePickupPin();

    // Create order
    const orderId = crypto.randomUUID().substring(0, 12);
    const order = await db.query<{ id: string }>(
      `INSERT INTO orders (id, shop_id, page_count, copies, color_mode, estimated_total, pickup_pin, file_url, customer_name, customer_phone, otp_verified) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        shop.id,
        validated.page_count,
        validated.copies,
        validated.color_mode,
        estimatedTotal,
        pickupPin,
        validated.file_url,
        validated.customer_name,
        validated.customer_phone,
        validated.otp_verified ? 1 : 0
      ]
    );

    // Send confirmation email
    await emailService.sendOrderConfirmation({
      ...validated,
      id: orderId,
      estimated_total: estimatedTotal,
      pickup_pin: pickupPin,
      shop: { name: shop.name, phone: shop.phone },
      created_at: new Date().toISOString()
    });

    return c.json({
      success: true,
      data: {
        order: {
          id: orderId,
          status: 'pending',
          page_count: validated.page_count,
          copies: validated.copies,
          color_mode: validated.color_mode,
          estimated_total: estimatedTotal,
          pickup_pin: pickupPin,
          file_url: validated.file_url,
          customer_name: validated.customer_name,
          customer_phone: validated.customer_phone,
          shop: {
            name: shop.name,
            phone: shop.phone
          }
        }
      }
    }, 201);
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

    console.error('Create order error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to create order'
      }
    }, 500);
  }
});

// Get orders (with optional filter by status)
router.get('/', async (c) => {
  try {
    const shopSlug = c.req.param('shopSlug') || c.req.path().split('/')[2];
    const status = c.req.query('status');
    const limit = parseInt(c.req.query('limit') || '50', 10);
    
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

    // Build query
    let sql = `SELECT o.*, p.payment_status, aj.agent_id, aj.status as agent_status 
               FROM orders o 
               LEFT JOIN payments p ON o.id = p.order_id 
               LEFT JOIN agent_health aj ON o.shop_id = aj.shop_id 
               WHERE o.shop_id = ? 
               ORDER BY o.created_at DESC 
               LIMIT ?`;
    
    const params = [shopId, limit];

    const results = await db.query(sql, params);

    return c.json({
      success: true,
      data: {
        orders: results,
        total: results.length
      }
    });
  } catch (error) {
    console.error('Get orders error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to fetch orders'
      }
    }, 500);
  }
});

export default router;