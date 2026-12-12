/**
 * Configuration management for Windows Agent
 */

export class Config {
  private _config: Record<string, string> = {
    AGENT_ID: '',
    SHOP_ID: '',
    API_BASE_URL: process.env.APP_URL || 'https://api.print.saas',
    TUNNEL_TOKEN: '',
    WS_URL: process.env.WS_URL || 'wss://ws.print.saas',
    PRINT_QUALITY: process.env.PRINT_QUALITY || 'standard',
    DEFAULT_COPIES: process.env.DEFAULT_COPIES || '1',
    DEFAULT_COLOR_MODE: process.env.DEFAULT_COLOR_MODE || 'bw',
    TUNNEL_PATH: process.env.TUNNEL_PATH || 'C:\\Program Files\\cloudflared',
    DOWNLOAD_PATH: process.env.DOWNLOAD_PATH || 'C:\\PrintJobs',
    TIMEOUT: process.env.AGENT_TIMEOUT || '30000',
    RETRY_ATTEMPTS: process.env.RETRY_ATTEMPTS || '3',
  };

  private validationErrors: string[] = [];

  get(key: string): string | undefined {
    return this._config[key] || process.env[key];
  }

  set(key: string, value: string) {
    this._config[key] = value;
  }

  validate(): boolean {
    this.validationErrors = [];
    
    if (!this.get('AGENT_ID')) {
      this.validationErrors.push('AGENT_ID is required');
    }
    
    if (!this.get('SHOP_ID')) {
      this.validationErrors.push('SHOP_ID is required');
    }
    
    if (!this.get('TUNNEL_TOKEN') && !this.get('CLOUDLARDTUNNEL_TOKEN')) {
      this.validationErrors.push('TUNNEL_TOKEN (or CLOUDLARDTUNNEL_TOKEN) is required');
    }

    return this.validationErrors.length === 0;
  }

  getValidationErrors(): string[] {
    return this.validationErrors;
  }

  getPublicConfig(): Record<string, string> {
    const publicKeys = [
      'AGENT_ID',
      'SHOP_ID',
      'API_BASE_URL',
      'PRINT_QUALITY',
      'DEFAULT_COPIES',
      'DEFAULT_COLOR_MODE'
    ];
    
    const publicConfig: Record<string, string> = {};
    publicKeys.forEach(key => {
      if (this._config[key]) {
        publicConfig[key] = this._config[key];
      }
    });
    
    return publicConfig;
  }

  // Getters for typed access
  get agentId(): string {
    return this.get('AGENT_ID')!;
  }

  get shopId(): string {
    return this.get('SHOP_ID')!;
  }

  get apiBaseUrl(): string {
    return this.get('API_BASE_URL')!;
  }

  get wsUrl(): string {
    return this.get('WS_URL')!;
  }

  get printQuality(): string {
    return this.get('PRINT_QUALITY')!;
  }

  get downloadPath(): string {
    return this.get('DOWNLOAD_PATH')!;
  }

  get timeout(): number {
    return parseInt(this.get('TIMEOUT') || '30000', 10);
  }

  get retryAttempts(): number {
    return parseInt(this.get('RETRY_ATTEMPTS') || '3', 10);
  }
}