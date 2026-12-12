import { Hono } from 'hono';
import type { AppEnv } from '../../types';
import { z } from 'zod';

const router = new Hono<AppEnv>();

// Get user's print jobs
router.get('/', async (c) => {
  try {
    const userId = c.req.header('X-User-ID') || c.req.query('user_id');
    const limit = parseInt(c.req.query('limit') || '50', 10);

    if (!userId) {
      return c.json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'User ID required'
        }
      }, 401);
    }

    const db = c.env?.PRINT_DB;
    const stmt = db
      .prepare(
        `SELECT pj.*, o.id as order_id, o.status as order_status, o.pickup_pin
         FROM print_jobs pj
         JOIN orders o ON pj.order_id = o.id
         WHERE o.customer_name = ? OR o.customer_phone = ?
         ORDER BY pj.created_at DESC
         LIMIT ?`
      )
      .bind(userId, userId, limit);
    const result = await stmt.all();
    const jobs = (result.results as unknown[]) || [];

    return c.json({
      success: true,
      data: {
        jobs,
        total: jobs.length
      }
    });
  } catch (error) {
    console.error('Get jobs error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to fetch jobs'
      }
    }, 500);
  }
});

// Get specific job
router.get('/:_id', async (c) => {
  try {
    const jobId = c.req.param('_id');
    const db = c.env?.PRINT_DB;
    const stmt = db
      .prepare(
        `SELECT pj.*, o.id as order_id, o.status as order_status, o.pickup_pin
         FROM print_jobs pj
         JOIN orders o ON pj.order_id = o.id
         WHERE pj.id = ?`
      )
      .bind(jobId);
    const result = await stmt.all();
    const jobs = (result.results as unknown[]) || [];

    if (jobs.length === 0) {
      return c.json({
        success: false,
        error: {
          code: 'JOB_NOT_FOUND',
          message: 'Job not found'
        }
      }, 404);
    }

    return c.json({
      success: true,
      data: {
        job: jobs[0]
      }
    });
  } catch (error) {
    console.error('Get job error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to fetch job'
      }
    }, 500);
  }
});

export default router;
