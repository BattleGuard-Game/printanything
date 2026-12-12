/**
 * Cloudflared tunnel service for the Windows Agent
 * Manages secure connection to the Print SaaS backend
 */

import * as childProcess from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { Config } from '../lib/config';

export class TunnelService {
  private config: Config;
  private tunnelProcess: childProcess.ChildProcess | null = null;
  private isTunneling: boolean = false;

  constructor(config: Config) {
    this.config = config;
  }

  async initialize() {
    console.log('Tunnel service initialized');
  }

  async connect() {
    if (!this.config.tunnelToken) {
      console.warn('No tunnel token configured, skipping tunnel setup');
      return;
    }

    return new Promise<void>((resolve, reject) => {
      console.log('Starting cloudflared tunnel...');
      
      const tunnelCommand = this.buildTunnelCommand();
      
      this.tunnelProcess = childProcess.exec(tunnelCommand, (error, stdout, stderr) => {
        if (error) {
          console.error('Tunnel error:', error);
          if (!this.isTunneling) {
            reject(error);
          }
          return;
        }
        
        if (stderr) {
          console.error('Tunnel stderr:', stderr);
        }
        
        console.log('Tunnel output:', stdout);
      });
      
      this.tunnelProcess.on('spawn', () => {
        this.isTunneling = true;
        console.log('Tunnel process spawned');
        resolve();
      });
      
      this.tunnelProcess.on('error', (error) => {
        console.error('Tunnel process error:', error);
        if (!this.isTunneling) {
          reject(error);
        }
      });
      
      // Set up disconnect on exit
      process.on('exit', () => {
        this.disconnect();
      });
    });
  }

  private buildTunnelCommand(): string {
    const tunnelPath = this.config.tunnelPath || 'cloudflared';
    const tunnelToken = this.config.tunnelToken;
    
    return `${tunnelPath} tunnel --url http://localhost:8787 --token ${tunnelToken}`;
  }

  async disconnect() {
    if (this.tunnelProcess) {
      console.log('Disconnecting tunnel...');
      this.isTunneling = false;
      this.tunnelProcess.kill('SIGTERM');
      
      // Wait a bit for graceful shutdown
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      this.tunnelProcess = null;
      console.log('Tunnel disconnected');
    }
  }

  getStatus(): { active: boolean; pid?: number } {
    return {
      active: this.isTunneling,
      pid: this.tunnelProcess?.pid,
    };
  }

  async checkCloudflared(): Promise<boolean> {
    try {
      const result = childProcess.execSync('cloudflared --version', { encoding: 'utf8' });
      console.log('Cloudflared version:', result.trim());
      return true;
    } catch (error) {
      console.error('Cloudflared not found or not in PATH');
      return false;
    }
  }

  async installCloudflared(): Promise<boolean> {
    try {
      console.log('Installing cloudflared...');
      
      // For Windows, download the .exe
      const downloadUrl = 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe';
      const outputPath = this.config.tunnelPath 
        ? path.join(this.config.tunnelPath, 'cloudflared.exe')
        : path.join(process.env.USERPROFILE || '', 'AppData\\Local\\cloudflared\\cloudflared.exe');
      
      // Create directory if needed
      const dir = path.dirname(outputPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      // Download (simplified - in production use proper download)
      console.log(`Would download to: ${outputPath}`);
      
      return true;
    } catch (error) {
      console.error('Failed to install cloudflared:', error);
      return false;
    }
  }

  async listTunnels(): Promise<string[]> {
    try {
      const result = childProcess.execSync('cloudflared tunnel list', { encoding: 'utf8' });
      const lines = result.split('\n').filter(line => line.trim());
      return lines;
    } catch (error) {
      console.error('Failed to list tunnels:', error);
      return [];
    }
  }

  async createTunnel(name: string): Promise<boolean> {
    try {
      console.log(`Creating tunnel: ${name}`);
      childProcess.execSync(`cloudflared tunnel create ${name}`, { stdio: 'inherit' });
      return true;
    } catch (error) {
      console.error('Failed to create tunnel:', error);
      return false;
    }
  }
}