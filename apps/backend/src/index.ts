import { Hono } from 'hono';
import { clerkMiddleware } from '@hono/clerk-middleware';
import { serve } from '@hono/node-server';

// Import routes
import customerRoutes from './routes/customer';
import shopRoutes from './routes/shop';
import adminRoutes from './routes/admin';
import agentRoutes from './routes/agent';
import apiRoutes from './routes/api';

// Import WebSocket server
import { setupWebSocket } from './lib/ws-server';

// Create Hono app
const app = new Hono();

// Middleware
app.use('*', clerkMiddleware({
  publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
  secretKey: process.env.CLERK_SECRET_KEY,
}));

// API routes
app.route('/api', apiRoutes);

// Shop-specific routes (e.g., /myshop/api/*)
app.route('/:shopSlug/api', shopRoutes);

// Customer routes (e.g., /myshop/api/* for public endpoints)
app.route('/:shopSlug', customerRoutes);

// Admin routes (super admin only)
app.route('/_internal', adminRoutes);

// Agent routes
app.route('/agent', agentRoutes);

// WebSocket upgrade
app.get('/ws/*', (c) => {
  const wsPair = setupWebSocket(c);
  return c.newWebSocket(wsPair[0], wsPair[1]);
});

// Root health check
app.get('/', (c) => {
  return c.json({
    success: true,
    message: 'Print SaaS API',
    version: '1.0.0',
    environment: process.env.ENVIRONMENT || 'development',
  });
});

// 404 handler
app.notFound((c) => {
  return c.json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'Endpoint not found',
    },
  }, 404);
});

// Error handler
app.onError((err, c) => {
  console.error('API Error:', err);
  return c.json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
    },
  }, 500);
});

export default {
  fetch: app.fetch,
  // Scheduled jobs
  scheduled: async (controller: ScheduledController) => {
    // Run cleanup jobs
    if (controller.scheduledTime) {
      console.log('Running scheduled job:', controller.cron);
    }
  },
};