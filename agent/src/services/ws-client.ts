/**
 * WebSocket client for the Windows Agent
 * Handles communication with the Print SaaS backend
 */

import WebSocket from 'ws';
import { Config } from '../lib/config';
import { PrintService } from './print-service';
import { registerAgent, unregisterAgent } from '../lib/agent-manager';

interface WsMessage {
  type: string;
  jobId?: string;
  orderId?: string;
  data?: any;
  timestamp: string;
}

export class WebSocketClient {
  private ws: WebSocket | null = null;
  private config: Config;
  private printService: PrintService;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private reconnectDelay: number = 5000;

  constructor(config: Config, printService?: PrintService) {
    this.config = config;
    this.printService = printService || new PrintService(config);
  }

  async initialize() {
    console.log('WebSocket client initialized');
  }

  async connect() {
    const wsUrl = this.config.wsUrl || `${this.config.apiBaseUrl.replace(/^http/, 'ws')}/ws`;
    
    return new Promise<void>((resolve, reject) => {
      console.log(`Connecting to WebSocket: ${wsUrl}`);
      
      this.ws = new WebSocket(wsUrl);
      
      this.ws.on('open', () => {
        console.log('WebSocket connected');
        this.reconnectAttempts = 0;
        
        // Register agent
        registerAgent(this.config.agentId, this.ws!);
        
        // Send registration message
        this.sendMessage({
          type: 'agent_registered',
          agentId: this.config.agentId,
          shopId: this.config.shopId,
        });
        
        resolve();
      });
      
      this.ws.on('message', (data) => {
        this.handleMessage(data);
      });
      
      this.ws.on('close', () => {
        console.log('WebSocket disconnected');
        unregisterAgent(this.config.agentId);
        this.attemptReconnect();
      });
      
      this.ws.on('error', (error) => {
        console.error('WebSocket error:', error);
      });
      
      // Set up heartbeat
      setInterval(() => {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          this.sendMessage({
            type: 'heartbeat',
            agentId: this.config.agentId,
            timestamp: new Date().toISOString(),
          });
        }
      }, 30000);
    });
  }

  private handleMessage(data: WebSocket.RawData) {
    try {
      const message = JSON.parse(data.toString()) as WsMessage;
      console.log('Received message:', message.type);
      
      switch (message.type) {
        case 'print_job':
          if (message.jobId && message.data) {
            this.handlePrintJob(message.jobId, message.data);
          }
          break;
          
        case 'agent_status':
          console.log('Agent status update:', message.data);
          break;
          
        case 'ping':
          this.sendMessage({
            type: 'pong',
            timestamp: new Date().toISOString(),
          });
          break;
          
        default:
          console.warn('Unknown message type:', message.type);
      }
    } catch (error) {
      console.error('Message handling error:', error);
    }
  }

  private async handlePrintJob(jobId: string, jobData: any) {
    try {
      console.log(`Processing print job: ${jobId}`);
      
      const { fileUrl, pageCount, copies, colorMode, orderId } = jobData;
      
      // Download file
      const filepath = await this.printService.downloadFile(fileUrl, orderId);
      
      // Print file
      const result = await this.printService.printFile(filepath, {
        copies,
        color: colorMode,
        quality: this.config.printQuality || 'standard',
      });
      
      // Send status update
      this.sendMessage({
        type: 'print_job_completed',
        jobId,
        orderId,
        success: result.success,
        error: result.error,
        timestamp: new Date().toISOString(),
      });
      
      // Cleanup downloaded file
      await this.printService.cleanupFile(filepath);
      
    } catch (error) {
      console.error(`Error processing print job ${jobId}:`, error);
      
      this.sendMessage({
        type: 'print_job_failed',
        jobId,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
    }
  }

  sendMessage(message: WsMessage) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        ...message,
        agentId: this.config.agentId,
        shopId: this.config.shopId,
      }));
    } else {
      console.warn('WebSocket not connected, cannot send message');
    }
  }

  sendStatusUpdate(status: string, message?: string) {
    this.sendMessage({
      type: 'status_update',
      status,
      message,
      timestamp: new Date().toISOString(),
    });
  }

  async disconnect() {
    if (this.ws) {
      unregisterAgent(this.config.agentId);
      this.ws.close();
      this.ws = null;
    }
  }

  getStatus(): { connected: boolean; reconnecting: boolean; attempts: number } {
    return {
      connected: this.ws !== null && this.ws.readyState === WebSocket.OPEN,
      reconnecting: this.reconnectAttempts > 0,
      attempts: this.reconnectAttempts,
    };
  }

  private attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`Attempting to reconnect (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      
      setTimeout(() => {
        this.connect().catch(console.error);
      }, this.reconnectDelay * this.reconnectAttempts);
    } else {
      console.error('Max reconnection attempts reached');
    }
  }
}