import { Hono } from 'hono';
import type { Env } from '../../types';

const settingsRoutes = new Hono<Env>();

const DEFAULT_SETTINGS = {
  system: {
    name: 'Print SaaS',
    logo: '',
    supportEmail: 'support@printsaas.com',
    maintenanceMode: false,
  },
  pricing: {
    defaultBwPrice: 2.0,
    defaultColorPrice: 10.0,
    currency: 'INR',
  },
  payments: {
    razorpayEnabled: false,
    razorpayKeyId: '',
    razorpaySecret: '',
    cashEnabled: true,
  },
  notifications: {
    emailEnabled: true,
    smsEnabled: false,
  },
  agent: {
    heartbeatInterval: 60000, // 1 minute
    maxClaimTime: 300000, // 5 minutes
  },
};

/**
 * GET /_internal/settings - Get system settings
 */
settingsRoutes.get('/', async (c) => {
  const db = c.env?.PRINT_DB;
  
  // Try to get from database first
  const settings = await db?.prepare(`
    SELECT key, value FROM system_settings
  `).all();
  
  // Build settings object from DB or use defaults
  const settingsObj: any = { ...DEFAULT_SETTINGS };
  
  if (settings?.results) {
    for (const setting of settings.results) {
      try {
        const parsed = JSON.parse(setting.value as string);
        const keys = String(setting.key).split('.');
        let current = settingsObj;
        
        for (let i = 0; i < keys.length - 1; i++) {
          if (!current[keys[i]]) current[keys[i]] = {};
          current = current[keys[i]];
        }
        
        if (current) {
          current[keys[keys.length - 1]] = parsed;
        }
      } catch (e) {
        // Skip invalid JSON settings
      }
    }
  }
  
  return c.json({
    success: true,
    data: {
      settings: settingsObj,
    },
  });
});

/**
 * PUT /_internal/settings - Update system settings
 */
settingsRoutes.put('/', async (c) => {
  const db = c.env?.PRINT_DB;
  const body = await c.req.json();
  
  // Validate settings structure
  const allowedSections = ['system', 'pricing', 'payments', 'notifications', 'agent'];
  const updates = Object.entries(body).filter(([key]) => allowedSections.includes(key));
  
  if (updates.length === 0) {
    return c.json({
      success: false,
      error: {
        code: 'INVALID_SETTINGS',
        message: 'No valid settings sections provided',
      },
    }, 400);
  }
  
  const now = new Date().toISOString();
  
  // Store each section as a separate setting
  for (const [section, value] of updates) {
    try {
      await db?.prepare(`
        INSERT INTO system_settings (key, value, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET value = ?, updated_at = ?
      `).bind(
        section,
        JSON.stringify(value),
        now,
        JSON.stringify(value),
        now
      ).run();
    } catch (e) {
      console.error(`Failed to update ${section} settings:`, e);
    }
  }
  
  return c.json({
    success: true,
    data: {
      message: 'Settings updated successfully',
      updatedSections: updates.map(([key]) => key),
    },
  });
});

/**
 * GET /_internal/settings/categories - Get settings categories
 */
settingsRoutes.get('/categories', async (c) => {
  return c.json({
    success: true,
    data: {
      categories: [
        {
          key: 'system',
          label: 'System Settings',
          description: 'Platform name, logo, and maintenance mode',
          settings: DEFAULT_SETTINGS.system,
        },
        {
          key: 'pricing',
          label: 'Pricing',
          description: 'Default pricing for black & white and color prints',
          settings: DEFAULT_SETTINGS.pricing,
        },
        {
          key: 'payments',
          label: 'Payment Methods',
          description: 'Configure Razorpay and cash payments',
          settings: DEFAULT_SETTINGS.payments,
        },
        {
          key: 'notifications',
          label: 'Notifications',
          description: 'Email and SMS notification settings',
          settings: DEFAULT_SETTINGS.notifications,
        },
        {
          key: 'agent',
          label: 'Agent Settings',
          description: 'Configure agent behavior and timeouts',
          settings: DEFAULT_SETTINGS.agent,
        },
      ],
    },
  });
});

/**
 * GET /_internal/settings/shops - Get shop settings template
 */
settingsRoutes.get('/shops/template', async (c) => {
  return c.json({
    success: true,
    data: {
      template: {
        bwPrice: DEFAULT_SETTINGS.pricing.defaultBwPrice,
        colorPrice: DEFAULT_SETTINGS.pricing.defaultColorPrice,
        razorpayEnabled: false,
        cashEnabled: true,
        isOnline: true,
        isActive: true,
      },
    },
  });
});

/**
 * GET /_internal/health - Health checks
 */
settingsRoutes.get('/health', async (c) => {
  const db = c.env?.PRINT_DB;
  
  // Check database connectivity
  let dbHealthy = true;
  let dbError: string | null = null;
  
  try {
    const result = await db?.prepare('SELECT 1 as test').first();
    if (!result) {
      dbHealthy = false;
      dbError = 'Database query failed';
    }
  } catch (e: any) {
    dbHealthy = false;
    dbError = e.message || 'Unknown database error';
  }
  
  // Get platform stats
  const stats = await db?.prepare(`
    SELECT 
      (SELECT COUNT(*) FROM shops WHERE is_active = 1) as activeShops,
      (SELECT COUNT(*) FROM users) as totalUsers,
      (SELECT COUNT(*) FROM orders) as totalOrders,
      (SELECT COUNT(*) FROM print_jobs) as totalJobs,
      (SELECT COUNT(*) FROM agent_health WHERE status = 'online') as onlineAgents
  `).first();
  
  const overallStatus = dbHealthy ? 'healthy' : 'degraded';
  
  return c.json({
    success: true,
    data: {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      checks: {
        database: {
          status: dbHealthy ? 'healthy' : 'unhealthy',
          error: dbError,
        },
        env: (globalThis as any).ENVIRONMENT || 'development',
      },
      stats: {
        activeShops: stats?.activeShops || 0,
        totalUsers: stats?.totalUsers || 0,
        totalOrders: stats?.totalOrders || 0,
        totalJobs: stats?.totalJobs || 0,
        onlineAgents: stats?.onlineAgents || 0,
      },
    },
  });
});

export default settingsRoutes;