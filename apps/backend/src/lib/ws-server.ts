/**
 * WebSocket server utilities for Cloudflare Workers
 * Uses the native WebSocketPair API available in Workers runtime
 */

// WebSocket connections by order ID
const connections = new Map<string, Set<WebSocket>>();
const agentConnections = new Map<string, WebSocket>();

interface WsClientMessage {
  type: string;
  orderId?: string;
  agentId?: string;
  data?: any;
  timestamp?: string;
}

/**
 * Set up a WebSocket connection for order tracking
 * Called from the /ws route in index.ts
 */
export function setupWebSocket(c: any): { server: WebSocket; client: WebSocket } {
  // Create WebSocket pair (Cloudflare Workers native API)
  const pair = new WebSocketPair();
  const { 0: server, 1: client } = pair as { 0: WebSocket; 1: WebSocket };

  // Accept the server-side socket
  server.accept();

  // Get order ID from query or path
  const orderId = c.req.query('order_id') || c.req.param('orderId') || c.req.param('id');

  if (orderId) {
    if (!connections.has(orderId)) {
      connections.set(orderId, new Set());
    }
    connections.get(orderId)?.add(server);
  }

  // Handle messages
  server.addEventListener('message', (event) => {
    try {
      const message = JSON.parse(event.data as string) as WsClientMessage;

      // Validate message structure
      if (!message.type) {
        server.send(JSON.stringify({
          success: false,
          error: {
            code: 'INVALID_MESSAGE',
            message: 'Message must have a type field',
          },
        }));
        return;
      }

      console.log('Received WS message:', message.type);

      switch (message.type) {
        case 'ping':
          server.send(JSON.stringify({
            type: 'pong',
            timestamp: new Date().toISOString(),
          }));
          break;

        case 'subscribe':
          // Subscribe to additional order updates
          if (message.orderId) {
            if (!connections.has(message.orderId)) {
              connections.set(message.orderId, new Set());
            }
            connections.get(message.orderId)?.add(server);
          }
          server.send(JSON.stringify({
            type: 'subscribed',
            orderId: message.orderId,
            timestamp: new Date().toISOString(),
          }));
          break;

        case 'agent_register':
          if (message.agentId) {
            agentConnections.set(message.agentId, server);
            console.log(`Agent ${message.agentId} registered via WebSocket`);
          }
          break;

        default:
          console.warn('Unknown message type:', message.type);
      }
    } catch (e) {
      server.send(JSON.stringify({
        success: false,
        error: {
          code: 'INVALID_JSON',
          message: 'Invalid JSON',
        },
      }));
    }
  });

  // Handle close
  server.addEventListener('close', () => {
    if (orderId && connections.has(orderId)) {
      connections.get(orderId)?.delete(server);
      if (connections.get(orderId)?.size === 0) {
        connections.delete(orderId);
      }
    }
  });

  // Handle errors
  server.addEventListener('error', (err) => {
    console.error('WebSocket error:', err);
  });

  return { server, client };
}

/**
 * Create a WebSocket response (for Cloudflare Workers)
 */
export function createWebSocketResponse(client: WebSocket, headers?: HeadersInit): Response {
  return new Response(null, {
    status: 101,
    webSocket: client,
    protocol: 'websocket',
    headers: headers || {},
  } as ResponseInit);
}

// Broadcast to order clients
export function broadcastToOrder(orderId: string, message: any) {
  const orderConnections = connections.get(orderId);
  if (orderConnections) {
    const payload = JSON.stringify(message);
    orderConnections.forEach((conn) => {
      if (conn.readyState === WebSocket.READY_STATE_OPEN) {
        conn.send(payload);
      }
    });
  }
}

// Broadcast to agent
export function broadcastToAgent(agentId: string, message: any) {
  const agentConn = agentConnections.get(agentId);
  if (agentConn && agentConn.readyState === WebSocket.READY_STATE_OPEN) {
    agentConn.send(JSON.stringify(message));
  }
}

// Register agent connection
export function registerAgent(agentId: string, ws: WebSocket) {
  agentConnections.set(agentId, ws);
}

// Unregister agent connection
export function unregisterAgent(agentId: string) {
  agentConnections.delete(agentId);
}

export { connections, agentConnections };
