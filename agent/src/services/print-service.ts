/**
 * Print service for the Windows Agent
 * Handles file downloads, print job execution
 */

import * as https from 'https';
import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';
import * as childProcess from 'child_process';
import { Config } from '../lib/config';
import { nanoid } from 'nanoid';

export class PrintService {
  private config: Config;
  private jobQueue: string[] = [];
  private isProcessing: boolean = false;

  constructor(config: Config) {
    this.config = config;
  }

  async initialize() {
    console.log('Print service initialized');
    await this.ensureDirectories();
  }

  private async ensureDirectories() {
    const downloadPath = this.config.downloadPath;
    if (!fs.existsSync(downloadPath)) {
      fs.mkdirSync(downloadPath, { recursive: true });
      console.log(`Created download directory: ${downloadPath}`);
    }
  }

  async downloadFile(url: string, orderId: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const filename = `${orderId}_${nanoid(8)}.pdf`;
      const filepath = path.join(this.config.downloadPath, filename);
      
      const client = url.startsWith('https') ? https : http;
      
      const file = fs.createWriteStream(filepath);
      
      client.get(url, (response) => {
        if (response.statusCode === 302 || response.statusCode === 301) {
          // Handle redirects
          const redirectUrl = response.headers.location;
          if (redirectUrl) {
            this.downloadFile(redirectUrl, orderId).then(resolve).catch(reject);
          }
          return;
        }
        
        if (response.statusCode !== 200) {
          reject(new Error(`HTTP ${response.statusCode}`));
          return;
        }
        
        response.pipe(file);
        
        file.on('finish', () => {
          file.close();
          resolve(filepath);
        });
      }).on('error', (err) => {
        fs.unlink(filepath, () => {});
        reject(err);
      });
    });
  }

  async printFile(filepath: string, options: { copies: number; color: 'bw' | 'color'; quality: string }): Promise<{ success: boolean; error?: string }> {
    return new Promise((resolve) => {
      try {
        // Validate file exists
        if (!fs.existsSync(filepath)) {
          resolve({ success: false, error: 'File not found' });
          return;
        }

        // Get default printer
        const printer = this.getDefaultPrinter();
        if (!printer) {
          resolve({ success: false, error: 'No default printer found' });
          return;
        }

        const copies = Math.max(1, Math.min(100, options.copies));
        const colorOption = options.color === 'color' ? '/c"Color' : '/d"Color=No"';
        const qualityOption = options.quality === 'high' ? '/d"Quality=High"' : '/d"Quality=Standard"';
        
        const command = `powershell -command "& {Start-Process -FilePath '${printer}' -ArgumentList '/n', '/q', '${filepath}' ${colorOption} ${qualityOption} -NoNewWindow }"`;
        
        const child = childProcess.exec(command, (error, stdout, stderr) => {
          if (error) {
            console.error('Print error:', error);
            resolve({ success: false, error: error.message });
            return;
          }
          
          console.log('Print job sent successfully');
          resolve({ success: true });
        });

        // Timeout after 30 seconds
        setTimeout(() => {
          if (child.pid) {
            child.kill();
            resolve({ success: false, error: 'Print timeout' });
          }
        }, 30000);
      } catch (error) {
        console.error('Print exception:', error);
        resolve({ success: false, error: error instanceof Error ? error.message : 'Print failed' });
      }
    });
  }

  private getDefaultPrinter(): string | null {
    try {
      // Try to get default printer using PowerShell
      const command = 'powershell -command "Get-WmiObject -Class Win32_Printer | Where-Object { $_.Default -eq $true } | Select-Object -ExpandProperty Name"';
      const result = childProcess.execSync(command, { encoding: 'utf8' }).trim();
      return result || null;
    } catch (error) {
      console.error('Failed to get default printer:', error);
      return null;
    }
  }

  async cleanupFile(filepath: string) {
    try {
      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
        console.log(`Cleaned up file: ${filepath}`);
      }
    } catch (error) {
      console.error('Cleanup error:', error);
    }
  }

  async getFileStats(filepath: string): Promise<{ size: number; exists: boolean }> {
    try {
      const stats = fs.statSync(filepath);
      return { size: stats.size, exists: true };
    } catch {
      return { size: 0, exists: false };
    }
  }

  async startJobProcessor() {
    this.isProcessing = true;
    console.log('Starting print job processor...');
    
    while (this.isProcessing) {
      if (this.jobQueue.length > 0) {
        const job = this.jobQueue.shift();
        if (job) {
          console.log(`Processing job: ${job}`);
          // Process job here
        }
      }
      
      // Wait before next check
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  shutdown() {
    this.isProcessing = false;
    this.jobQueue = [];
    console.log('Print service shut down');
  }
}