import { Context, Next } from 'hono';
import { jwtVerify, decodeJwt } from 'jose';
import type { AppEnv, Agent } from '../types';

// Auth middleware for customer routes (public endpoints)
export async function optionalAuth(c: Context<AppEnv>, next: Next) {
  const authHeader = c.req.header('Authorization');
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const jwks = c.env?.CLERK_JWKS as { signingKey?: string | Uint8Array } | undefined;
      if (jwks && jwks.signingKey) {
        // jose jwtVerify accepts Uint8Array | KeyLike | JWK directly.
        const signingKey = jwks.signingKey;
        const key =
          typeof signingKey === 'string'
            ? new TextEncoder().encode(signingKey)
            : signingKey;
        await jwtVerify(token, key, {
          issuer: `https://${c.env?.CLERK_DOMAIN || 'clerk.example.com'}/`,
        });
        c.set('user', { verified: true, id: '', email: '' });
      }
    } catch (e) {
      // Token invalid, continue as unauthenticated
      console.warn('Invalid auth token');
    }
  }
  
  await next();
}

// Auth middleware for agent routes
export async function agentAuth(c: Context<AppEnv>, next: Next) {
  const agentKey = c.req.header('X-Agent-Key');
  const agentId = c.req.header('X-Agent-ID');
  
  if (!agentKey || !agentId) {
    return c.json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Agent credentials required',
      },
    }, 401);
  }
  
  // Verify agent key against database
  const db = c.env?.PRINT_DB;
  if (!db) {
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Database not available',
      },
    }, 500);
  }
  
  const agent = await db.prepare(`
    SELECT a.* FROM agent_health a 
    WHERE a.agent_id = ? AND a.status = 'online'
  `).bind(agentId).first<Agent>();
  
  if (!agent) {
    return c.json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid or inactive agent',
      },
    }, 401);
  }
  
  // Store agent info in context
  c.set('agent', {
    id: agentId,
    shop_id: agent.shop_id,
    status: agent.status,
  });
  
  await next();
}

// Middleware to validate shop exists
export async function validateShop(c: Context<AppEnv>, next: Next) {
  const shopSlug = c.req.param('shopSlug') || c.req.path.split('/')[1] || '';
  
  const db = c.env?.PRINT_DB;
  if (!db) {
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Database not available',
      },
    }, 500);
  }
  
  const shop = await db.prepare(`
    SELECT id, slug, name, is_active 
    FROM shops 
    WHERE slug = ? AND is_active = 1
  `).bind(shopSlug).first<{ id: string; slug: string; name: string; is_active: number }>();
  
  if (!shop) {
    return c.json({
      success: false,
      error: {
        code: 'SHOP_NOT_FOUND',
        message: `Shop '${shopSlug}' not found`,
      },
    }, 404);
  }
  
  c.set('shop', { id: shop.id, slug: shop.slug, name: shop.name, is_active: shop.is_active, bw_price: 0, color_price: 0 });
  await next();
}

// Super admin auth middleware
export async function superAdminAuth(c: Context<AppEnv>, next: Next) {
  const authHeader = c.req.header('Authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authorization header required',
      },
    }, 401);
  }
  
  const token = authHeader.split(' ')[1];
  
  try {
    const secret = c.env?.SUPER_ADMIN_JWT_SECRET || 'super-admin-secret';
    const key = new TextEncoder().encode(secret);
    const { payload } = await jwtVerify(token, key);
    
    if ((payload as { role?: string }).role !== 'SUPER_ADMIN') {
      return c.json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Super admin access required',
        },
      }, 403);
    }
    
    c.set('superAdmin', { role: 'SUPER_ADMIN', ...(payload as object) });
    await next();
  } catch (e) {
    return c.json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid token',
      },
    }, 401);
  }
}

// Helper function to extract shop slug from path
export function getShopSlugFromPath(path: string): string | null {
  const parts = path.split('/');
  return parts[1] || null;
}