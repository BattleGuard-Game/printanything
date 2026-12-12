// Database schema for Cloudflare D1 (SQLite)
// Run migrations via wrangler d1 migrations

export const schema = `
-- Users table (for super admin users, shop owners)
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
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Shops table (multi-tenant)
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
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY NOT NULL,
    shop_id TEXT NOT NULL REFERENCES shops(id),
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
    FOREIGN KEY (shop_id) REFERENCES shops(id)
);

-- Print Jobs table
CREATE TABLE IF NOT EXISTS print_jobs (
    id TEXT PRIMARY KEY NOT NULL,
    order_id TEXT NOT NULL REFERENCES orders(id),
    agent_id TEXT,
    status TEXT CHECK(status IN ('pending', 'processing', 'printing', 'completed', 'error')) DEFAULT 'pending',
    file_url TEXT NOT NULL,
    page_count INTEGER NOT NULL,
    copies INTEGER NOT NULL DEFAULT 1,
    color_mode TEXT CHECK(color_mode IN ('bw', 'color')) NOT NULL,
    assigned_at TEXT,
    started_at TEXT,
    completed_at TEXT,
    error_message TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- OTP table
CREATE TABLE IF NOT EXISTS otps (
    id TEXT PRIMARY KEY NOT NULL,
    email TEXT NOT NULL,
    code TEXT NOT NULL,
    purpose TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    used INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Payments table
CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY NOT NULL,
    order_id TEXT NOT NULL REFERENCES orders(id),
    razorpay_payment_id TEXT,
    razorpay_order_id TEXT,
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'INR',
    status TEXT CHECK(status IN ('pending', 'paid', 'failed', 'refunded')) DEFAULT 'pending',
    payment_method TEXT CHECK(payment_method IN ('RAZORPAY', 'CASH')) NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Agent Health table
CREATE TABLE IF NOT EXISTS agent_health (
    id TEXT PRIMARY KEY NOT NULL,
    agent_id TEXT NOT NULL,
    shop_id TEXT NOT NULL REFERENCES shops(id),
    status TEXT CHECK(status IN ('online', 'offline', 'maintenance')) DEFAULT 'offline',
    last_heartbeat TEXT,
    tunnel_status TEXT DEFAULT 'disconnected',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_orders_shop_id ON orders(shop_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_print_jobs_order_id ON print_jobs(order_id);
CREATE INDEX IF NOT EXISTS idx_print_jobs_status ON print_jobs(status);
CREATE INDEX IF NOT EXISTS idx_agents_shop_id ON agent_health(shop_id);
CREATE INDEX IF NOT EXISTS idx_otps_email ON otps(email);
CREATE INDEX IF NOT EXISTS idx_otps_expires ON otps(expires_at);
`

// Migration versions
export const migrations = [
    {
        tag: '2024-01-01-initial-schema',
        sql: `
            ${schema}
        `
    }
]