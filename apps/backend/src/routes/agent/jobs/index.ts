import { Hono } from 'hono';
import type { AppEnv } from '../../../types';
import { z } from 'zod';
import { generateId } from '../../../lib/utils';

const jobsRoutes = new Hono<AppEnv>();

const claimJobSchema = z.object({
  agentId: z.string(),
  shopId: z.string().uuid(),
});

/**
 * POST /agent/jobs/claim - Claim a print job
 */
jobsRoutes.post('/claim', async (c) => {
  const db = c.env?.PRINT_DB;
  
  const body = await c.req.json();
  const result = claimJobSchema.safeParse(body);
  
  if (!result.success) {
    return c.json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid claim data',
        details: result.error.errors,
      },
    }, 400);
  }
  
  const { agentId, shopId } = result.data;
  
  // Verify agent is online for this shop
  const agentHealth = await db?.prepare(`
    SELECT id, status, last_heartbeat FROM agent_health 
    WHERE agent_id = ? AND shop_id = ?
  `).bind(agentId, shopId).first();
  
  if (!agentHealth || agentHealth.status !== 'online') {
    return c.json({
      success: false,
      error: {
        code: 'AGENT_UNAVAILABLE',
        message: 'Agent is not available for job assignment',
      },
    }, 400);
  }
  
  // Find an available job that needs printing (not assigned to any agent)
  const availableJob = await db?.prepare(`
    SELECT o.id as order_id, o.file_url, o.page_count, o.copies, o.color_mode,
           o.customer_name, o.customer_phone, o.pickup_pin
    FROM orders o
    LEFT JOIN print_jobs pj ON o.id = pj.order_id AND pj.status IN ('pending', 'processing')
    WHERE o.shop_id = ? 
      AND o.status IN ('confirmed', 'printing')
      AND pj.id IS NULL
      AND o.print_status IN ('printing', 'printed')
    ORDER BY o.created_at ASC
    LIMIT 1
  `).bind(shopId).first();
  
  if (!availableJob) {
    return c.json({
      success: false,
      error: {
        code: 'NO_JOBS_AVAILABLE',
        message: 'No print jobs available for claiming',
      },
    }, 404);
  }
  
  // Create print job record
  const printJobId = generateId();
  const now = new Date().toISOString();
  
  await db?.prepare(`
    INSERT INTO print_jobs (
      id, order_id, agent_id, status, file_url, page_count, copies,
      color_mode, assigned_at, created_at, updated_at
    ) VALUES (?, ?, ?, 'processing', ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    printJobId,
    availableJob.order_id,
    agentId,
    availableJob.file_url,
    availableJob.page_count,
    availableJob.copies,
    availableJob.color_mode,
    now,
    now,
    now
  ).run();
  
  // Update order status
  await db?.prepare(`
    UPDATE orders 
    SET status = 'printing', print_status = 'processing', updated_at = ?
    WHERE id = ?
  `).bind(now, availableJob.order_id).run();
  
  return c.json({
    success: true,
    data: {
      message: 'Job claimed successfully',
      job: {
        id: printJobId,
        orderId: availableJob.order_id,
        agentId,
        status: 'processing',
        fileUrl: availableJob.file_url,
        pageCount: availableJob.page_count,
        copies: availableJob.copies,
        colorMode: availableJob.color_mode,
        assignedAt: now,
        customer: {
          name: availableJob.customer_name,
          phone: availableJob.customer_phone,
          pickupPin: availableJob.pickup_pin,
        },
      },
    },
  }, 201);
});

export default jobsRoutes;