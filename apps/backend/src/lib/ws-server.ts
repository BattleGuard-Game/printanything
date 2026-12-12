import { WebSocket } from 'ws';
import type { Context } from 'hono';

// WebSocket connections by order ID
const connections = new Map<string, Set<WebSocket>>();
const agentConnections = new Map<string, WebSocket>();

export function setupWebSocket(c: Context) {
  const socketPair = new WebSocket.Server({ 
    noDelay: true,
    perMessageDeflate: false 
  });
  
  const ws = new WebSocket('ws://localhost:8787/ws');
  
  // Handle connection
  ws.on('connection', (connection) => {
    // Store connection
    const orderId = c.req.param('orderId') || c.req.query('order_id');
    if (orderId) {
      if (!connections.has(orderId)) {
        connections.set(orderId, new Set());
      }
      connections.get(orderId)?.add(connection);
    }
    
    // Handle messages
    connection.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        // Validate message structure
        if (!message.type) {
          connection.send(JSON.stringify({
            success: false,
            error: {
              code: 'INVALID_MESSAGE',
              message: 'Message must have a type field'
            }
          }));
          return;
        }
        console.log('Received WS message:', message);
      } catch (e) {
        connection.send(JSON.stringify({
          success: false,
          error: {
            code: 'INVALID_JSON',
            message: 'Invalid JSON'
          }
        }));
      }
    });
    
    // Handle close
    connection.on('close', () => {
      if (orderId && connections.has(orderId)) {
        connections.get(orderId)?.delete(connection);
        if (connections.get(orderId)?.size === 0) {
          connections.delete(orderId);
        }
      }
    });
  });
  
  return [ws, ws] as [WebSocket, WebSocket];
}

// Broadcast to order clients
export function broadcastToOrder(orderId: string, message: any) {
  const orderConnections = connections.get(orderId);
  if (orderConnections) {
    orderConnections.forEach(conn => {
      if (conn.readyState === WebSocket.OPEN) {
        conn.send(JSON.stringify(message));
      }
    });
  }
}

// Broadcast to agent
export function broadcastToAgent(agentId: string, message: any) {
  const agentConn = agentConnections.get(agentId);
  if (agentConn && agentConn.readyState === WebSocket.OPEN) {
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