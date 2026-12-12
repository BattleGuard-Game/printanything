export interface Shop {
  id: string;
  name: string;
  slug: string;
  logo_url?: string;
  banner_url?: string;
  address: string;
  phone: string;
  email: string;
  bw_price: number;
  color_price: number;
  razorpay_enabled: boolean;
  cash_enabled: boolean;
  is_online: boolean;
  is_active: boolean;
}

export interface Order {
  id: string;
  shop_id: string;
  status: 'pending' | 'payment_pending' | 'confirmed' | 'printing' | 'printed' | 'ready' | 'picked_up' | 'cancelled';
  print_status: 'pending' | 'queued' | 'printing' | 'printed' | 'completed' | 'error';
  page_count: number;
  copies: number;
  color_mode: 'bw' | 'color';
  estimated_total: number;
  pickup_pin: string;
  file_url?: string;
  customer_name?: string;
  customer_phone?: string;
  created_at: string;
  updated_at: string;
  completed_at?: string;
}

export interface PrintJob {
  id: string;
  order_id: string;
  agent_id?: string;
  status: 'pending' | 'processing' | 'printing' | 'completed' | 'error';
  file_url: string;
  page_count: number;
  copies: number;
  color_mode: 'bw' | 'color';
  assigned_at?: string;
  started_at?: string;
  completed_at?: string;
  error_message?: string;
}

export interface WebSocketMessage {
  type: 'order_update' | 'status_update' | 'agent_heartbeat' | 'print_progress';
  order_id?: string;
  print_job_id?: string;
  status?: Order['status'];
  print_status?: PrintJob['status'];
  progress?: number;
  message?: string;
  timestamp: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export interface Customer {
  id: string;
  email: string;
  name?: string;
  phone?: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role?: 'SUPER_ADMIN' | 'SHOP_OWNER';
  shopId?: string;
  shopName?: string;
  phone?: string;
  email_verified: boolean;
  otp_verified: boolean;
  created_at: string;
  updated_at: string;
}