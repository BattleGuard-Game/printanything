import { Hono } from 'hono';
import type { AppEnv } from '../../types';

// Import upload routes for public endpoint (no shop auth required)
import uploadRoutes from './upload';

const apiRoutes = new Hono<AppEnv>();

// Health check endpoint (no auth required)
apiRoutes.get('/health', async (c) => {
  return c.json({
    success: true,
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
    },
  });
});

// Version endpoint
apiRoutes.get('/version', async (c) => {
  return c.json({
    success: true,
    data: {
      version: '1.0.0',
      build: 'dev',
      environment: 'development',
    },
  });
});

// Image upload endpoint (public - no shop required)
apiRoutes.route('/upload', uploadRoutes);

// API root
apiRoutes.get('/', async (c) => {
  return c.json({
    success: true,
    data: {
      message: 'Print SaaS API',
      version: '1.0.0',
      endpoints: [
        { method: 'GET', path: '/api/health', description: 'Health check' },
        { method: 'GET', path: '/api/version', description: 'API version info' },
        { method: 'POST', path: '/api/upload/image', description: 'Upload image (multipart/form-data with file field)' },
      ],
    },
  });
});

export default apiRoutes;