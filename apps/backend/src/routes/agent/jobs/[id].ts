import { Hono } from 'hono';
import type { AppEnv } from '../../../types';
import { z } from 'zod';

const jobDetailRoutes = new Hono<AppEnv>();

const jobIdSchema = z.string().uuid();

/**
 * PUT /agent/jobs/[id]/start - Mark job as printing
 */
jobDetailRoutes.put('/start', async (c) => {
  const db = c.env?.PRINT_DB;
  
  const jobId = c.req.param('id');
  
  if (!jobIdSchema.safeParse(jobId).success) {
    return c.json({
      success: false,
      error: {
        code: 'INVALID_ID',
        message: 'Invalid job ID format',
      },
    }, 400);
  }
  
  const body = await c.req.json();
  const { agentId } = body;
  
  if (!agentId) {
    return c.json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Agent ID required',
      },
    }, 400);
  }
  
  const now = new Date().toISOString();
  
  // Verify job belongs to this agent and is in processing status
  const existingJob = await db?.prepare(`
    SELECT id, order_id, status, agent_id 
    FROM print_jobs 
    WHERE id = ? AND agent_id = ?
  `).bind(jobId, agentId).first();
  
  if (!existingJob) {
    return c.json({
      success: false,
      error: {
        code: 'JOB_NOT_FOUND',
        message: 'Job not found or not assigned to this agent',
      },
    }, 404);
  }
  
  if (existingJob.status !== 'processing') {
    return c.json({
      success: false,
      error: {
        code: 'INVALID_STATE',
        message: 'Job must be in processing state to start',
      },
    }, 400);
  }
  
  // Update job status
  await db?.prepare(`
    UPDATE print_jobs 
    SET status = 'printing', started_at = ?, updated_at = ?
    WHERE id = ?
  `).bind(now, now, jobId).run();
  
  return c.json({
    success: true,
    data: {
      message: 'Job started',
      job: {
        id: jobId,
        status: 'printing',
        startedAt: now,
      },
    },
  });
});

/**
 * PUT /agent/jobs/[id]/complete - Mark job as completed
 */
jobDetailRoutes.put('/complete', async (c) => {
  const db = c.env?.PRINT_DB;
  
  const jobId = c.req.param('id');
  
  if (!jobIdSchema.safeParse(jobId).success) {
    return c.json({
      success: false,
      error: {
        code: 'INVALID_ID',
        message: 'Invalid job ID format',
      },
    }, 400);
  }
  
  const body = await c.req.json();
  const { agentId } = body;
  
  if (!agentId) {
    return c.json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Agent ID required',
      },
    }, 400);
  }
  
  const now = new Date().toISOString();
  
  // Verify job belongs to this agent
  const existingJob = await db?.prepare(`
    SELECT id, order_id, status, agent_id 
    FROM print_jobs 
    WHERE id = ? AND agent_id = ?
  `).bind(jobId, agentId).first();
  
  if (!existingJob) {
    return c.json({
      success: false,
      error: {
        code: 'JOB_NOT_FOUND',
        message: 'Job not found or not assigned to this agent',
      },
    }, 404);
  }
  
  // Update job status
  await db?.prepare(`
    UPDATE print_jobs 
    SET status = 'completed', completed_at = ?, updated_at = ?
    WHERE id = ?
  `).bind(now, now, jobId).run();
  
  // Update order status
  await db?.prepare(`
    UPDATE orders 
    SET status = 'printed', print_status = 'completed', updated_at = ?
    WHERE id = (SELECT order_id FROM print_jobs WHERE id = ?)
  `).bind(now, jobId).run();
  
  return c.json({
    success: true,
    data: {
      message: 'Job completed successfully',
      job: {
        id: jobId,
        status: 'completed',
        completedAt: now,
      },
    },
  });
});

/**
 * PUT /agent/jobs/[id]/error - Report job error
 */
jobDetailRoutes.put('/error', async (c) => {
  const db = c.env?.PRINT_DB;
  
  const jobId = c.req.param('id');
  
  if (!jobIdSchema.safeParse(jobId).success) {
    return c.json({
      success: false,
      error: {
        code: 'INVALID_ID',
        message: 'Invalid job ID format',
      },
    }, 400);
  }
  
  const body = await c.req.json();
  const { agentId, errorMessage } = body;
  
  if (!agentId || !errorMessage) {
    return c.json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Agent ID and error message required',
      },
    }, 400);
  }
  
  const now = new Date().toISOString();
  
  // Verify job belongs to this agent
  const existingJob = await db?.prepare(`
    SELECT id, order_id, status, agent_id 
    FROM print_jobs 
    WHERE id = ? AND agent_id = ?
  `).bind(jobId, agentId).first();
  
  if (!existingJob) {
    return c.json({
      success: false,
      error: {
        code: 'JOB_NOT_FOUND',
        message: 'Job not found or not assigned to this agent',
      },
    }, 404);
  }
  
  // Update job status with error
  await db?.prepare(`
    UPDATE print_jobs 
    SET status = 'error', error_message = ?, updated_at = ?
    WHERE id = ?
  `).bind(errorMessage, now, jobId).run();
  
  // Update order status
  await db?.prepare(`
    UPDATE orders 
    SET status = 'error', print_status = 'error', updated_at = ?
    WHERE id = (SELECT order_id FROM print_jobs WHERE id = ?)
  `).bind(now, jobId).run();
  
  return c.json({
    success: true,
    data: {
      message: 'Job error reported',
      job: {
        id: jobId,
        status: 'error',
        errorMessage,
      },
    },
  });
});

export default jobDetailRoutes;