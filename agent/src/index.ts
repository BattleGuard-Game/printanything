#!/usr/bin/env npx ts-node
/**
 * Print SaaS Windows Agent
 * Downloads print jobs from Cloudflare Tunnel and prints them locally
 */

import { PrintService } from './services/print-service';
import { WebSocketClient } from './services/ws-client';
import { TunnelService } from './services/tunnel-service';
import { Config } from './lib/config';
import * as fs from 'fs';
import * as path from 'path';

class PrintAgent {
  private printService: PrintService;
  private wsClient: WebSocketClient;
  private tunnelService: TunnelService;
  private config: Config;
  private isRunning: boolean = false;

  constructor() {
    this.config = new Config();
    this.printService = new PrintService(this.config);
    this.wsClient = new WebSocketClient(this.config);
    this.tunnelService = new TunnelService(this.config);
  }

  async initialize() {
    console.log('🖨️  Initializing Print SaaS Agent...');
    
    // Validate configuration
    if (!this.config.validate()) {
      console.error('❌ Configuration validation failed');
      console.error(this.config.getValidationErrors().join('\n'));
      process.exit(1);
    }

    // Initialize services
    await this.printService.initialize();
    await this.wsClient.initialize();
    await this.tunnelService.initialize();
    
    console.log('✅ Agent initialized successfully');
  }

  async start() {
    this.isRunning = true;
    console.log('🚀 Starting Print Agent...');
    
    // Start tunnel connection
    await this.tunnelService.connect();
    
    // Connect to WebSocket
    await this.wsClient.connect();
    
    // Start print job processor
    this.printService.startJobProcessor();
    
    // Setup graceful shutdown
    process.on('SIGTERM', () => this.stop());
    process.on('SIGINT', () => this.stop());
  }

  async stop() {
    console.log('\n🛑 Stopping Print Agent...');
    this.isRunning = false;
    
    await this.wsClient.disconnect();
    await this.tunnelService.disconnect();
    await this.printService.shutdown();
    
    console.log('✅ Agent stopped successfully');
    process.exit(0);
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      tunnelStatus: this.tunnelService.getStatus(),
      wsStatus: this.wsClient.getStatus(),
      config: this.config.getPublicConfig()
    };
  }
}

// Load environment variables
import * as dotenv from 'dotenv';
dotenv.config();

// Start agent
const agent = new PrintAgent();
agent.initialize().then(() => {
  return agent.start();
}).catch((error) => {
  console.error('❌ Failed to start agent:', error);
  process.exit(1);
});