import { Hono } from 'hono';
import type { AppEnv } from '../../types';

// Import customer routes
import authRoutes from '../auth';
import orderRoutes from '../orders';
import orderDetailRoutes from '../orders/[id]';
import jobsRoutes from '../jobs';
import { validateShop } from '../../middleware/auth';

const customerRoutes = new Hono<AppEnv>();

// Apply shop validation middleware to all customer routes
customerRoutes.use('*', validateShop);

// Mount routes
customerRoutes.route('/api/auth', authRoutes);
customerRoutes.route('/api/order', orderRoutes);
customerRoutes.route('/api/order', orderDetailRoutes);
customerRoutes.route('/api/jobs', jobsRoutes);

// Shop info endpoint
customerRoutes.get('/info', async (c) => {
  const shop = c.get('shop');
  const db = c.env?.PRINT_DB;
  
  if (!shop) {
    return c.json({
      success: false,
      error: {
        code: 'SHOP_NOT_FOUND',
        message: 'Shop not found',
      },
    }, 404);
  }
  
  // Get additional shop info
  const shopDetails = await db?.prepare(`
    SELECT is_online, is_active, razorpay_enabled, cash_enabled
    FROM shops 
    WHERE id = ?
  `).bind(shop.id).first();
  
  return c.json({
    success: true,
    data: {
      shop: {
        id: shop.id,
        slug: shop.slug,
        name: shop.name,
        logoUrl: shop.logo_url,
        bannerUrl: shop.banner_url,
        address: shop.address,
        phone: shop.phone,
        email: shop.email,
        bwPrice: shop.bw_price,
        colorPrice: shop.color_price,
        isOnline: shopDetails?.is_online ?? true,
        isActive: shopDetails?.is_active ?? true,
        razorpayEnabled: shopDetails?.razorpay_enabled ?? false,
        cashEnabled: shopDetails?.cash_enabled ?? true,
      },
    },
  });
});

// Root shop route
customerRoutes.get('/', async (c) => {
  const shop = c.get('shop');
  
  return c.json({
    success: true,
    data: {
      shop: {
        id: shop?.id,
        slug: shop?.slug,
        name: shop?.name,
      },
      message: `Welcome to ${shop?.name || 'Print SaaS'}`,
    },
  });
});

export default customerRoutes;