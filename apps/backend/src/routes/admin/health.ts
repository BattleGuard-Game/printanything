import { Hono } from 'hono';
import type { Env } from '../../types';

const healthRoutes = new Hono<Env>();

/**
 * GET /_internal/health - Health check endpoint
 * Returns detailed platform health information
 */
healthRoutes.get('/', async (c) => {
  const db = c.env?.PRINT_DB;
  const now = new Date().toISOString();
  
  // Check database connectivity
  let database: { status: 'healthy' | 'unhealthy'; latency: number; error: string | null } = {
    status: 'healthy',
    latency: 0,
    error: null,
  };
  
  const dbStart = Date.now();
  try {
    const result = await db?.prepare('SELECT 1 as test').first();
    database.latency = Date.now() - dbStart;
    
    if (!result) {
      database.status = 'unhealthy';
      database.error = 'Database query failed';
    }
  } catch (e: any) {
    database.status = 'unhealthy';
    database.latency = Date.now() - dbStart;
    database.error = e.message || 'Unknown database error';
  }
  
  // Get platform statistics
  const stats = await db?.prepare(`
    SELECT 
      (SELECT COUNT(*) FROM shops WHERE is_active = 1) as activeShops,
      (SELECT COUNT(*) FROM shops) as totalShops,
      (SELECT COUNT(*) FROM users) as totalUsers,
      (SELECT COUNT(*) FROM orders) as totalOrders,
      (SELECT COUNT(*) FROM orders WHERE status IN ('printing', 'printed', 'ready')) as printingOrders,
      (SELECT COUNT(*) FROM print_jobs) as totalJobs,
      (SELECT COUNT(*) FROM print_jobs WHERE status = 'processing') as processingJobs,
      (SELECT COUNT(*) FROM agent_health WHERE status = 'online') as onlineAgents,
      (SELECT COUNT(*) FROM agent_health) as totalAgents,
      (SELECT COUNT(*) FROM otps WHERE expires_at > ? AND used = 0) as pendingOtps
  `).bind(now).first();
  
  // Get recent errors (if any)
  const recentErrors = await db?.prepare(`
    SELECT error_message, created_at 
    FROM print_jobs 
    WHERE error_message IS NOT NULL 
    ORDER BY created_at DESC 
    LIMIT 5
  `).all();
  
  const overallStatus = database.status === 'healthy' ? 'healthy' : 'degraded';
  
  return c.json({
    success: true,
    data: {
      status: overallStatus,
      timestamp: now,
      version: '1.0.0',
      checks: {
        database,
        api: {
          status: 'healthy' as const,
        },
      },
      stats: {
        shops: {
          total: stats?.totalShops || 0,
          active: stats?.activeShops || 0,
        },
        users: {
          total: stats?.totalUsers || 0,
        },
        orders: {
          total: stats?.totalOrders || 0,
          printing: stats?.printingOrders || 0,
        },
        jobs: {
          total: stats?.totalJobs || 0,
          processing: stats?.processingJobs || 0,
        },
        agents: {
          total: stats?.totalAgents || 0,
          online: stats?.onlineAgents || 0,
        },
        pendingOtps: stats?.pendingOtps || 0,
      },
      recentErrors: recentErrors?.results || [],
    },
  });
});

/**
 * GET /_internal/health/detailed - Detailed health check with metrics
 * More comprehensive health check for monitoring
 */
healthRoutes.get('/detailed', async (c) => {
  const db = c.env?.PRINT_DB;
  const startTime = Date.now();
  
  const health = {
    database: await checkDatabase(db),
    redis: await checkRedis(c),
    environment: checkEnvironment(),
    timestamp: new Date().toISOString(),
  };
  
  const totalTime = Date.now() - startTime;
  
  const overallStatus = health.database.healthy ? 'healthy' : 'unhealthy';
  
  return c.json({
    success: true,
    data: {
      status: overallStatus,
      timestamp: health.timestamp,
      checkTime: `${totalTime}ms`,
      checks: health,
    },
  });
});

async function checkDatabase(db: D1Database | undefined) {
  const start = Date.now();
  
  if (!db) {
    return {
      healthy: false,
      latency: 0,
      error: 'Database not configured',
    };
  }
  
  try {
    await db.prepare('SELECT 1').first();
    return {
      healthy: true,
      latency: Date.now() - start,
    };
  } catch (e: unknown) {
    const error = e as Error;
    return {
      healthy: false,
      latency: Date.now() - start,
      error: error.message,
    };
  }
}

async function checkRedis(c: { env?: unknown }) {
  // Redis check would go here if using Redis for caching
  return {
    healthy: true,
    latency: 1,
    note: 'Redis not configured',
  };
}

function checkEnvironment() {
  return {
    environment: (globalThis as any).ENVIRONMENT || 'development',
    platform: 'cloudflare',
  };
}

export default healthRoutes;