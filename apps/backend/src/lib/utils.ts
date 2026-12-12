/**
 * Utility functions for the print SaaS backend
 */

import { nanoid } from 'nanoid';

export function generateId(): string {
  return nanoid(12);
}

export function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function generatePickupPin(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let pin = '';
  for (let i = 0; i < 4; i++) {
    pin += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pin;
}

export function generateOrderId(): string {
  return nanoid(12);
}

export function generateCustomerId(): string {
  return nanoid(10);
}

export function generateJobId(): string {
  return nanoid(12);
}

export function generateAgentId(): string {
  return nanoid(12);
}

export function formatCurrency(amount: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

export function parseCurrency(value: string): number {
  return parseFloat(value.replace(/[^\d.-]/g, '')) || 0;
}

export function calculatePrice(
  pageCount: number,
  copies: number,
  colorMode: 'bw' | 'color',
  bwPrice: number = 2.0,
  colorPrice: number = 10.0
): number {
  const pricePerPage = colorMode === 'color' ? colorPrice : bwPrice;
  return pricePerPage * pageCount * copies;
}

export function formatDateTime(date: string | Date): string {
  return new Date(date).toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function daysSince(date: string | Date): number {
  const now = Date.now();
  const target = new Date(date).getTime();
  return Math.floor((now - target) / (1000 * 60 * 60 * 24));
}

export function isValidUrl(string: string): boolean {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
}

export function sanitizePhoneNumber(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function isValidPhoneNumber(phone: string): boolean {
  const sanitized = sanitizePhoneNumber(phone);
  return sanitized.length >= 10 && sanitized.length <= 15;
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    pending: 'bg-slate-100 text-slate-800',
    payment_pending: 'bg-amber-100 text-amber-800',
    confirmed: 'bg-blue-100 text-blue-800',
    printing: 'bg-purple-100 text-purple-800',
    printed: 'bg-green-100 text-green-800',
    ready: 'bg-green-100 text-green-800',
    picked_up: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800',
  };
  return colors[status] || 'bg-slate-100 text-slate-800';
}

export function getStatusBadge(status: string): string {
  const badges: Record<string, string> = {
    pending: 'badge-pending',
    payment_pending: 'badge-payment',
    confirmed: 'badge-confirmed',
    printing: 'badge-printing',
    printed: 'badge-printed',
    ready: 'badge-ready',
    picked_up: 'badge-completed',
    cancelled: 'badge-cancelled',
  };
  return badges[status] || 'badge-default';
}

// Rate limiter (in-memory for development, use Redis in production)
export class RateLimiter {
  private windows: Map<string, number[]> = new Map();
  private maxRequests: number;
  private windowMs: number;

  constructor(maxRequests: number = 100, windowMs: number = 60000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  async check(key: string): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
    const now = Date.now();
    const window = this.windows.get(key) || [];
    
    // Remove old requests
    const recent = window.filter(time => now - time < this.windowMs);
    
    const allowed = recent.length < this.maxRequests;
    const remaining = Math.max(0, this.maxRequests - recent.length);
    const resetAt = recent.length > 0 ? recent[0] + this.windowMs : now;
    
    if (allowed) {
      recent.push(now);
      this.windows.set(key, recent);
    }
    
    return { allowed, remaining, resetAt };
  }

  async consume(key: string): Promise<{ success: boolean; remaining: number; resetAt: number }> {
    const result = await this.check(key);
    return {
      success: result.allowed,
      remaining: result.remaining - 1,
      resetAt: result.resetAt
    };
  }

  clear(key?: string) {
    if (key) {
      this.windows.delete(key);
    } else {
      this.windows.clear();
    }
  }
}

export const globalRateLimiter = new RateLimiter();