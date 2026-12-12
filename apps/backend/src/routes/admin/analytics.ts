import { Hono } from 'hono';
import type { Env } from '../../types';
import { z } from 'zod';

const analyticsRoutes = new Hono<Env>();

const analyticsFilterSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  shopId: z.string().uuid().optional(),
});

/**
 * GET /_internal/analytics - Platform-wide analytics
 */
analyticsRoutes.get('/', async (c) => {
  const db = c.env?.PRINT_DB;
  const query = c.req.query();
  
  const filters = analyticsFilterSchema.safeParse({
    startDate: query.startDate,
    endDate: query.endDate,
    shopId: query.shopId,
  });
  
  if (!filters.success) {
    return c.json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid filter parameters',
        details: filters.error.errors,
      },
    }, 400);
  }
  
  const { startDate, endDate, shopId } = filters.data;
  const now = new Date().toISOString();
  
  // Build WHERE clause
  const whereConditions: string[] = [];
  const params: any[] = [];
  
  if (shopId) {
    whereConditions.push('shop_id = ?');
    params.push(shopId);
  }
  
  if (startDate) {
    whereConditions.push('created_at >= ?');
    params.push(startDate);
  }
  
  if (endDate) {
    whereConditions.push('created_at <= ?');
    params.push(endDate);
  }
  
  const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';
  
  // Get orders breakdown by status
  const ordersByStatus = await db?.prepare(`
    SELECT status, COUNT(*) as count FROM orders ${whereClause}
    GROUP BY status
  `).bind(...params).all();
  
  // Get print jobs breakdown by status
  const jobsByStatus = await db?.prepare(`
    SELECT status, COUNT(*) as count FROM print_jobs ${whereClause}
    GROUP BY status
  `).bind(...params).all();
  
  // Get total revenue
  const revenueResult = await db?.prepare(`
    SELECT SUM(estimated_total) as total, COUNT(*) as orderCount 
    FROM orders ${whereClause} AND status IN ('printing', 'printed', 'ready')
  `).bind(...params).first();
  
  // Get total print jobs
  const totalJobsResult = await db?.prepare(`
    SELECT COUNT(*) as total FROM print_jobs ${whereClause}
  `).bind(...params).first();
  
  // Get active agents
  const activeAgentsResult = await db?.prepare(`
    SELECT COUNT(*) as count FROM agent_health WHERE status = 'online'
  `).first();
  
  // Get orders over time (daily)
  const dailyOrders = await db?.prepare(`
    SELECT DATE(created_at) as date, COUNT(*) as count, SUM(estimated_total) as revenue
    FROM orders 
    WHERE created_at >= COALESCE(? || ' 00:00:00', '2024-01-01 00:00:00')
      AND created_at <= COALESCE(? || ' 23:59:59', ?)
    ${shopId ? 'AND shop_id = ?' : ''}
    GROUP BY DATE(created_at)
    ORDER BY date DESC
    LIMIT 30
  `).bind(
    startDate || null,
    endDate || null,
    now.split('T')[0],
    ...(shopId ? [shopId] : [])
  ).all();
  
  // Get monthly stats
  const monthlyStats = await db?.prepare(`
    SELECT 
      strftime('%Y-%m', created_at) as month,
      COUNT(*) as orders,
      SUM(estimated_total) as revenue,
      AVG(estimated_total) as avgOrderValue
    FROM orders 
    WHERE created_at >= date('now', '-6 months')
    ${shopId ? 'AND shop_id = ?' : ''}
    GROUP BY strftime('%Y-%m', created_at)
    ORDER BY month DESC
  `).bind(shopId ? [shopId] : []).all();
  
  return c.json({
    success: true,
    data: {
      summary: {
        totalOrders: revenueResult?.orderCount || 0,
        totalRevenue: revenueResult?.total || 0,
        totalJobs: totalJobsResult?.total || 0,
        activeAgents: activeAgentsResult?.count || 0,
      },
      ordersByStatus: ((ordersByStatus?.results || []) as Array<{ status: string; count: number }>).reduce((acc: Record<string, number>, row) => {
        acc[row.status as string] = row.count;
        return acc;
      }, {} as Record<string, number>) || {},
      jobsByStatus: ((jobsByStatus?.results || []) as Array<{ status: string; count: number }>).reduce((acc: Record<string, number>, row) => {
        acc[row.status as string] = row.count;
        return acc;
      }, {} as Record<string, number>) || {},
      dailyOrders: dailyOrders?.results || [],
      monthlyStats: monthlyStats?.results || [],
      filters: {
        startDate: startDate || 'All time',
        endDate: endDate || now.split('T')[0],
        shopId: shopId || 'All shops',
      },
    },
  });
});

/**
 * GET /_internal/analytics/shops - Shop-specific analytics
 */
analyticsRoutes.get('/shops/:shopId', async (c) => {
  const db = c.env?.PRINT_DB;
  const shopId = c.req.param('shopId');
  
  const shop = await db?.prepare('SELECT * FROM shops WHERE id = ?').bind(shopId).first();
  if (!shop) {
    return c.json({
      success: false,
      error: {
        code: 'SHOP_NOT_FOUND',
        message: 'Shop not found',
      },
    }, 404);
  }
  
  // Get orders breakdown
  const ordersByStatus = await db?.prepare(`
    SELECT status, COUNT(*) as count FROM orders WHERE shop_id = ?
    GROUP BY status
  `).bind(shopId).all();
  
  // Get print jobs breakdown
  const jobsByStatus = await db?.prepare(`
    SELECT status, COUNT(*) as count FROM print_jobs 
    WHERE order_id IN (SELECT id FROM orders WHERE shop_id = ?)
    GROUP BY status
  `).bind(shopId).all();
  
  // Get total revenue
  const revenueResult = await db?.prepare(`
    SELECT SUM(estimated_total) as total, COUNT(*) as count 
    FROM orders WHERE shop_id = ?
  `).bind(shopId).first();
  
  // Get average order value by color mode
  const avgOrderValues = await db?.prepare(`
    SELECT color_mode, AVG(estimated_total) as avg, COUNT(*) as count
    FROM orders 
    WHERE shop_id = ? AND status NOT IN ('cancelled', 'error')
    GROUP BY color_mode
  `).bind(shopId).all();
  
  // Get daily revenue
  const dailyRevenue = await db?.prepare(`
    SELECT DATE(created_at) as date, SUM(estimated_total) as revenue, COUNT(*) as orders
    FROM orders 
    WHERE shop_id = ?
    GROUP BY DATE(created_at)
    ORDER BY date DESC
    LIMIT 30
  `).bind(shopId).all();
  
  return c.json({
    success: true,
    data: {
      shop: {
        id: shop.id,
        name: shop.name,
        slug: shop.slug,
      },
      stats: {
        totalOrders: revenueResult?.count || 0,
        totalRevenue: revenueResult?.total || 0,
        ordersByStatus: ((ordersByStatus?.results || []) as Array<{ status: string; count: number }>).reduce((acc: Record<string, number>, row) => {
          acc[row.status] = row.count;
          return acc;
        }, {} as Record<string, number>) || {},
        jobsByStatus: ((jobsByStatus?.results || []) as Array<{ status: string; count: number }>).reduce((acc: Record<string, number>, row) => {
          acc[row.status] = row.count;
          return acc;
        }, {} as Record<string, number>) || {},
        avgOrderValue: avgOrderValues?.results || [],
        dailyRevenue: dailyRevenue?.results || [],
      },
    },
  });
});

export default analyticsRoutes;