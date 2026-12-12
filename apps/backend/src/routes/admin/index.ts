import { Hono } from 'hono';
import type { AppEnv } from '../../types';

// Import admin routes
import shopsRoutes from './shops';
import analyticsRoutes from './analytics';
import usersRoutes from './users';
import settingsRoutes from './settings';
import healthRoutes from './health';

// Super admin auth middleware
import { superAdminAuth } from '../../middleware/auth';

const adminRoutes = new Hono<AppEnv>();

// Apply super admin auth middleware to all routes
adminRoutes.use('*', superAdminAuth);

// Mount sub-routes - order matters (more specific routes first)
adminRoutes.route('/health', healthRoutes);
adminRoutes.route('/settings', settingsRoutes);
adminRoutes.route('/analytics', analyticsRoutes);
adminRoutes.route('/shops', shopsRoutes);
adminRoutes.route('/users', usersRoutes);

// Default route for admin
adminRoutes.get('/', async (c) => {
  return c.json({
    success: true,
    data: {
      message: 'Admin API',
      version: '1.0.0',
      routes: [
        { method: 'GET', path: '/_internal/shops', description: 'List all shops' },
        { method: 'POST', path: '/_internal/shops', description: 'Create a shop' },
        { method: 'GET', path: '/_internal/shops/:id', description: 'Get shop details' },
        { method: 'PUT', path: '/_internal/shops/:id', description: 'Update shop' },
        { method: 'DELETE', path: '/_internal/shops/:id', description: 'Delete shop' },
        { method: 'GET', path: '/_internal/analytics', description: 'Platform analytics' },
        { method: 'GET', path: '/_internal/users', description: 'List all users' },
        { method: 'POST', path: '/_internal/users', description: 'Create a user' },
        { method: 'GET', path: '/_internal/users/:id', description: 'Get user details' },
        { method: 'PUT', path: '/_internal/users/:id', description: 'Update user' },
        { method: 'DELETE', path: '/_internal/users/:id', description: 'Delete user' },
        { method: 'GET', path: '/_internal/settings', description: 'Get system settings' },
        { method: 'PUT', path: '/_internal/settings', description: 'Update system settings' },
        { method: 'GET', path: '/_internal/health', description: 'Health check' },
      ],
    },
  });
});

export default adminRoutes;