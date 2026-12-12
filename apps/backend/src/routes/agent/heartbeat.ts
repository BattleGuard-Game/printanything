import { Hono } from 'hono';
import type { AppEnv } from '../../types';
import { z } from 'zod';

const agentRoutes = new Hono<AppEnv>();

const heartbeatSchema = z.object({
  agentId: z.string(),
  shopId: z.string(),
  status: z.enum(['online', 'offline', 'maintenance']).default('online'),
  tunnelStatus: z.enum(['connected', 'disconnected', 'connecting']).optional(),
});

/**
 * POST /agent/heartbeat - Agent status update
 */
agentRoutes.post('/', async (c) => {
  const db = c.env?.PRINT_DB;
  
  const body = await c.req.json();
  const result = heartbeatSchema.safeParse(body);
  
  if (!result.success) {
    return c.json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid heartbeat data',
        details: result.error.errors,
      },
    }, 400);
  }
  
  const { agentId, shopId, status, tunnelStatus = 'disconnected' } = result.data;
  
  const now = new Date().toISOString();
  
  // Check if agent exists for this shop
  const existingAgent = await db?.prepare(`
    SELECT id, shop_id FROM agent_health 
    WHERE agent_id = ? AND shop_id = ?
  `).bind(agentId, shopId).first();
  
  let agentRecord;
  
  if (existingAgent) {
    // Update existing agent heartbeat
    await db?.prepare(`
      UPDATE agent_health 
      SET status = ?, tunnel_status = ?, last_heartbeat = ?, updated_at = ?
      WHERE agent_id = ?
    `).bind(status, tunnelStatus, now, now, agentId).run();
    
    agentRecord = await db?.prepare(`
      SELECT * FROM agent_health WHERE agent_id = ?
    `).bind(agentId).first();
  } else {
    // Create new agent record
    const agentRecordId = crypto.randomUUID();
    
    await db?.prepare(`
      INSERT INTO agent_health (
        id, agent_id, shop_id, status, last_heartbeat, tunnel_status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      agentRecordId,
      agentId,
      shopId,
      status,
      now,
      tunnelStatus,
      now,
      now
    ).run();
    
    agentRecord = await db?.prepare(`
      SELECT * FROM agent_health WHERE agent_id = ?
    `).bind(agentId).first();
  }
  
  return c.json({
    success: true,
    data: {
      message: 'Heartbeat recorded',
      agent: {
        id: agentId,
        shopId,
        status,
        tunnelStatus,
        lastHeartbeat: now,
      },
    },
  });
});

export default agentRoutes;