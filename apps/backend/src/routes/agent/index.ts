import { Hono } from 'hono';
import type { AppEnv } from '../../types';

// Import agent routes
import heartbeatRoutes from './heartbeat';
import jobsRoutes from './jobs';
import jobDetailRoutes from './jobs/[id]';

const agentRoutes = new Hono<AppEnv>();

// Mount sub-routes
agentRoutes.route('/heartbeat', heartbeatRoutes);
agentRoutes.route('/jobs', jobsRoutes);
agentRoutes.route('/jobs/:id', jobDetailRoutes);

export default agentRoutes;