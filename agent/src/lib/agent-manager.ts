/**
 * Agent manager for Windows Agent
 * Handles agent registration and connection management
 */

import WebSocket from 'ws';
import { Config } from './config';

interface AgentInfo {
  id: string;
  shopId: string;
  status: 'online' | 'offline' | 'maintenance';
  lastHeartbeat: Date;
  tunnelStatus: 'connected' | 'disconnected' | 'connecting';
  version: string;
}

const agents = new Map<string, AgentInfo>();
const agentConnections = new Map<string, WebSocket>();

export function registerAgent(agentId: string, ws: WebSocket): void {
  agentConnections.set(agentId, ws);
  
  const existingAgent = agents.get(agentId);
  if (existingAgent) {
    existingAgent.status = 'online';
    existingAgent.lastHeartbeat = new Date();
    agents.set(agentId, existingAgent);
  } else {
    agents.set(agentId, {
      id: agentId,
      shopId: '',
      status: 'online',
      lastHeartbeat: new Date(),
      tunnelStatus: 'connected',
      version: '1.0.0',
    } as AgentInfo);
  }
  
  console.log(`Agent ${agentId} registered`);
}

export function unregisterAgent(agentId: string): void {
  agentConnections.delete(agentId);
  const agent = agents.get(agentId);
  if (agent) {
    agent.status = 'offline';
    agent.tunnelStatus = 'disconnected';
    console.log(`Agent ${agentId} unregistered`);
  }
}

export function updateAgentStatus(
  agentId: string, 
  updates: Partial<AgentInfo>
): void {
  const agent = agents.get(agentId);
  if (agent) {
    agents.set(agentId, { ...agent, ...updates });
  }
}

export function getAgent(agentId: string): AgentInfo | undefined {
  return agents.get(agentId);
}

export function getAgentsByShop(shopId: string): AgentInfo[] {
  return Array.from(agents.values()).filter(a => a.shopId === shopId);
}

export function getAllAgents(): AgentInfo[] {
  return Array.from(agents.values());
}

export function hasActiveConnection(agentId: string): boolean {
  const connection = agentConnections.get(agentId);
  return connection !== undefined && connection.readyState === WebSocket.OPEN;
}

export function broadcastToAgent(agentId: string, message: any): boolean {
  const connection = agentConnections.get(agentId);
  if (connection && connection.readyState === WebSocket.OPEN) {
    connection.send(JSON.stringify(message));
    return true;
  }
  return false;
}

export function getAgentHealth(): { online: number; offline: number; maintenance: number } {
  const counts = { online: 0, offline: 0, maintenance: 0 };
  
  agents.forEach(agent => {
    switch (agent.status) {
      case 'online': counts.online++; break;
      case 'offline': counts.offline++; break;
      case 'maintenance': counts.maintenance++; break;
    }
  });
  
  return counts;
}

// Cleanup function to remove stale connections
export function cleanupStaleAgents(): void {
  const now = Date.now();
  const staleThreshold = 5 * 60 * 1000; // 5 minutes
  
  agents.forEach((agent, agentId) => {
    if (agent.status === 'online' && 
        now - agent.lastHeartbeat.getTime() > staleThreshold) {
      agent.status = 'offline';
      agent.tunnelStatus = 'disconnected';
      console.log(`Agent ${agentId} marked as offline (stale heartbeat)`);
    }
  });
}