// Shared types for the print SaaS backend
// Cloudflare Workers bindings and context variables

// ---------------------------------------------------------------------------
// Domain models (matching D1 schema)
// ---------------------------------------------------------------------------

export interface Shop {
  id: string;
  slug: string;
  name: string;
  is_active: number;
  bw_price: number;
  color_price: number;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  logo_url?: string | null;
  banner_url?: string | null;
  razorpay_enabled?: number | null;
  cash_enabled?: number | null;
  is_online?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export interface Order {
  id: string;
  shop_id: string;
  status: string;
  print_status: string;
  page_count: number;
  copies: number;
  color_mode: 'bw' | 'color';
  estimated_total: number;
  pickup_pin: string;
  file_url?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  otp_verified?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
  completed_at?: string | null;
  [key: string]: unknown;
}

export interface PrintJob {
  id: string;
  order_id: string;
  agent_id?: string | null;
  status: string;
  file_url?: string | null;
  page_count: number;
  copies: number;
  color_mode: string;
  assigned_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  error_message?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export interface Payment {
  id: string;
  order_id: string;
  razorpay_payment_id?: string | null;
  razorpay_order_id?: string | null;
  amount: number;
  currency: string;
  status: string;
  payment_method: string;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export interface Otp {
  id: string;
  email: string;
  code: string;
  purpose: string;
  expires_at: string;
  used?: number | null;
  created_at?: string | null;
}

export interface AgentHealth {
  id: string;
  agent_id: string;
  shop_id: string;
  status: string;
  last_heartbeat?: string | null;
  tunnel_status?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export interface Customer {
  id: string;
  token?: string;
  name?: string | null;
  email?: string | null;
  role?: string | null;
  shop_id?: string | null;
  phone?: string | null;
  email_verified?: number | null;
  otp_verified?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export interface Agent {
  id?: string;
  shop_id?: string;
  shopId?: string;
  status?: string;
  [key: string]: unknown;
}

export interface AuthUser {
  id: string;
  email: string;
  role?: string;
  shop_id?: string;
  [key: string]: unknown;
}

export interface SuperAdmin {
  id?: string;
  email?: string;
  role: string;
  [key: string]: unknown;
}

// ---------------------------------------------------------------------------
// Hono environment (env bindings + context variables)
// ---------------------------------------------------------------------------

// Cloudflare type extensions in Workers runtime
// D1Database, KVNamespace, R2Bucket, D1Result are available globally in Workers

/**
 * Cloudflare Workers bindings exposed on `c.env`.
 * Binding names MUST match the `binding` fields in .wrangler/config.toml.
 */
export interface Bindings {
  PRINT_DB: D1Database;
  PRINT_KV: KVNamespace;
  PRINT_R2?: R2Bucket;  // Optional - using ImgBB for images instead
  AI?: Ai;
  RESEND_API_KEY?: string;
  CLERK_SECRET_KEY?: string;
  CLERK_JWKS?: unknown;
  CLERK_DOMAIN?: string;
  SUPER_ADMIN_JWT_SECRET?: string;
  IMGBB_API_KEY?: string;  // ImgBB API key for image uploads
}

/**
 * Context variables set via c.set(...), read via c.get(...).
 */
export interface Variables {
  shop: Shop;
  agent?: Agent;
  user?: AuthUser;
  superAdmin?: SuperAdmin;
}

/**
 * AppEnv is passed to every Hono instance so that c.env (Bindings) 
 * and c.get/c.set (Variables) are fully typed.
 */
export type AppEnv = {
  Bindings: Bindings;
  Variables: Variables;
};

// Alias for backward compatibility - use AppEnv directly
export type Env = AppEnv;

// ---------------------------------------------------------------------------
// HTTP response types
// ---------------------------------------------------------------------------

export type ApiResponse<T = unknown> = {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
};

// Pagination response
export type PaginatedResponse<T> = {
  data: {
    items: T[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  };
};

// ---------------------------------------------------------------------------
// OTP verification
// ---------------------------------------------------------------------------

export type OtpVerification = {
  email: string;
  otp: string;
  shopId: string;
  verified: boolean;
  expiresAt: string;
};

// ---------------------------------------------------------------------------
// Other types
// ---------------------------------------------------------------------------

export type AgentAuthHeaders = {
  'X-Agent-ID': string;
  'X-Agent-Key': string;
};

export type JobClaimRequest = {
  agentId: string;
  jobIds: string[];
};

export type JobStatusUpdate = {
  status: 'pending' | 'claimed' | 'printing' | 'completed' | 'error' | 'cancelled';
  error?: string;
  metadata?: Record<string, unknown>;
};