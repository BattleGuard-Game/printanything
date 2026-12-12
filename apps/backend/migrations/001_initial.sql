-- Initial database schema for Multi-Tenant Print SaaS
-- Run with: wrangler d1 migrations apply print-saas-db

-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY NOT NULL,
    email TEXT NOT NULL UNIQUE,
    name TEXT,
    role TEXT CHECK(role IN ('SUPER_ADMIN', 'SHOP_OWNER')) NOT NULL,
    shop_id TEXT,
    phone TEXT,
    email_verified INTEGER DEFAULT 0,
    otp_verified INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    last_login_at TEXT
);

-- Create shops table (multi-tenant)
CREATE TABLE IF NOT EXISTS shops (
    id TEXT PRIMARY KEY NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    logo_url TEXT,
    banner_url TEXT,
    address TEXT,
    phone TEXT,
    email TEXT,
    bw_price REAL DEFAULT 2.0,
    color_price REAL DEFAULT 10.0,
    razorpay_enabled INTEGER DEFAULT 0,
    cash_enabled INTEGER DEFAULT 1,
    is_online INTEGER DEFAULT 1,
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    last_seen_at TEXT
);

-- Create orders table
CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY NOT NULL,
    shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    status TEXT CHECK(status IN ('pending', 'payment_pending', 'confirmed', 'printing', 'printed', 'ready', 'picked_up', 'cancelled')) DEFAULT 'pending',
    print_status TEXT CHECK(print_status IN ('pending', 'queued', 'printing', 'printed', 'completed', 'error')) DEFAULT 'pending',
    page_count INTEGER NOT NULL,
    copies INTEGER NOT NULL DEFAULT 1,
    color_mode TEXT CHECK(color_mode IN ('bw', 'color')) NOT NULL,
    estimated_total REAL NOT NULL,
    pickup_pin TEXT NOT NULL,
    file_url TEXT,
    customer_name TEXT,
    customer_phone TEXT,
    otp_verified INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    completed_at TEXT,
    cancelled_reason TEXT,
    FOREIGN KEY (shop_id) REFERENCES shops(id)
);

-- Create print_jobs table
CREATE TABLE IF NOT EXISTS print_jobs (
    id TEXT PRIMARY KEY NOT NULL,
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    agent_id TEXT,
    status TEXT CHECK(status IN ('pending', 'processing', 'printing', 'completed', 'error', 'cancelled')) DEFAULT 'pending',
    file_url TEXT NOT NULL,
    page_count INTEGER NOT NULL,
    copies INTEGER NOT NULL DEFAULT 1,
    color_mode TEXT CHECK(color_mode IN ('bw', 'color')) NOT NULL,
    assigned_at TEXT,
    started_at TEXT,
    completed_at TEXT,
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Create payments table
CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY NOT NULL,
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    razorpay_payment_id TEXT UNIQUE,
    razorpay_order_id TEXT UNIQUE,
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'INR',
    status TEXT CHECK(status IN ('pending', 'paid', 'failed', 'refunded')) DEFAULT 'pending',
    payment_method TEXT CHECK(payment_method IN ('RAZORPAY', 'CASH')) NOT NULL,
    cash_verified_by TEXT REFERENCES users(id),
    cash_verified_at TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Create OTP table for email verification
CREATE TABLE IF NOT EXISTS otps (
    id TEXT PRIMARY KEY NOT NULL,
    email TEXT NOT NULL,
    code TEXT NOT NULL,
    purpose TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    used INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (email) REFERENCES users(email)
);

-- Create agent health table
CREATE TABLE IF NOT EXISTS agent_health (
    id TEXT PRIMARY KEY NOT NULL,
    agent_id TEXT NOT NULL UNIQUE,
    shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    status TEXT CHECK(status IN ('online', 'offline', 'maintenance')) DEFAULT 'offline',
    last_heartbeat TEXT,
    tunnel_status TEXT DEFAULT 'disconnected',
    version TEXT,
    platform TEXT DEFAULT 'windows',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Create analytics events table
CREATE TABLE IF NOT EXISTS analytics_events (
    id TEXT PRIMARY KEY NOT NULL,
    event_type TEXT NOT NULL,
    shop_id TEXT REFERENCES shops(id) ON DELETE SET NULL,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
    data TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_analytics_shop (shop_id),
    INDEX idx_analytics_user (user_id),
    INDEX idx_analytics_order (order_id),
    INDEX idx_analytics_type_time (event_type, created_at)
);

-- Create webhooks table for async processing
CREATE TABLE IF NOT EXISTS webhooks (
    id TEXT PRIMARY KEY NOT NULL,
    provider TEXT NOT NULL,
    event_type TEXT NOT NULL,
    payload TEXT NOT NULL,
    processed INTEGER DEFAULT 0,
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_webhooks_provider (provider),
    INDEX idx_webhooks_unprocessed (processed, created_at)
);

-- Create system settings table
CREATE TABLE IF NOT EXISTS system_settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL,
    type TEXT DEFAULT 'string',
    description TEXT,
    updated_by TEXT REFERENCES users(id),
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Create default settings
INSERT OR IGNORE INTO system_settings (key, value, type, description) VALUES 
('OTP_LENGTH', '6', 'number', 'Length of OTP codes'),
('OTP_EXPIRY', '600', 'number', 'OTP expiry time in seconds'),
('MAX_RETRIES', '3', 'number', 'Maximum retry attempts for failed operations'),
('TUNNEL_KEEPALIVE', '30', 'number', 'Tunnel keepalive interval in seconds'),
('WS_HEARTBEAT', '60', 'number', 'WebSocket heartbeat interval in seconds');

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_orders_shop_status ON orders(shop_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_print_jobs_status ON print_jobs(status);
CREATE INDEX IF NOT EXISTS idx_print_jobs_order ON print_jobs(order_id);
CREATE INDEX IF NOT EXISTS idx_print_jobs_agent ON print_jobs(agent_id);
CREATE INDEX IF NOT EXISTS idx_agents_shop_status ON agent_health(shop_id, status);
CREATE INDEX IF NOT EXISTS idx_agents_last_heartbeat ON agent_health(last_heartbeat DESC);
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_otps_email ON otps(email);
CREATE INDEX IF NOT EXISTS idx_otps_expires ON otps(expires_at);
CREATE INDEX IF NOT EXISTS idx_otps_purpose ON otps(purpose, used);