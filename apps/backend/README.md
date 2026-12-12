# Print SaaS Backend API

A multi-tenant print SaaS platform backend built with Hono.js, TypeScript, and Cloudflare Workers.

## Architecture

- **Framework**: Hono.js
- **Database**: Cloudflare D1 (SQLite)
- **Authentication**: Clerk
- **Email**: Resend
- **Validation**: Zod

## Environment Variables

Set the following environment variables via `wrangler secret`:

```bash
RESEND_API_KEY=your_resend_api_key
CLERK_SECRET_KEY=your_clerk_secret_key
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
SUPER_ADMIN_JWT_SECRET=change_this_in_production
```

## API Routes

### Customer Routes (Public)

All customer routes require a valid `shopSlug` in the URL.

#### Authentication

- **POST** `/:shopSlug/api/auth/request-otp` - Send OTP email
- **PUT** `/:shopSlug/api/auth/resend-otp` - Resend OTP
- **POST** `/:shopSlug/api/auth/verify-otp` - Verify OTP and login

#### Orders

- **GET** `/:shopSlug/api/order` - List orders (with pagination)
- **POST** `/:shopSlug/api/order` - Create new order
- **GET** `/:shopSlug/api/order/[id]` - Get specific order
- **PUT** `/:shopSlug/api/order/[id]/cancel` - Cancel order

#### Jobs

- **GET** `/:shopSlug/api/jobs` - Get user's print jobs

#### Shop Info

- **GET** `/:shopSlug/info` - Get shop information

### Admin Routes (Super Admin)

All admin routes are under `/_internal` and require super admin authentication.

#### Authentication

Use Bearer token with JWT (role must be `SUPER_ADMIN`):

```
Authorization: Bearer <jwt_token>
```

#### Shops

- **GET** `/_internal/shops` - List all shops
- **POST** `/_internal/shops` - Create a shop
- **GET** `/_internal/shops/[id]` - Get shop details
- **PUT** `/_internal/shops/[id]` - Update shop
- **DELETE** `/_internal/shops/[id]` - Delete shop (soft delete)

#### Analytics

- **GET** `/_internal/analytics` - Platform-wide analytics
- **GET** `/_internal/analytics/shops/:shopId` - Shop-specific analytics

#### Users

- **GET** `/_internal/users` - List all users
- **POST** `/_internal/users` - Create a user
- **GET** `/_internal/users/[id]` - Get user details
- **PUT** `/_internal/users/[id]` - Update user
- **DELETE** `/_internal/users/[id]` - Delete user

#### Settings

- **GET** `/_internal/settings` - Get system settings
- **PUT** `/_internal/settings` - Update settings
- **GET** `/_internal/settings/categories` - Get settings categories

#### Health

- **GET** `/_internal/health` - Health check with stats

### Agent Routes

Agent routes use X-Agent-ID and X-Agent-Key headers for authentication.

#### Heartbeat

- **POST** `/agent/heartbeat` - Agent status update

#### Jobs

- **POST** `/agent/jobs/claim` - Claim a print job
- **PUT** `/agent/jobs/[id]/start` - Mark job as printing
- **PUT** `/agent/jobs/[id]/complete` - Mark job as completed
- **PUT** `/agent/jobs/[id]/error` - Report job error

## Response Format

All successful responses follow this format:

```json
{
  "success": true,
  "data": { ... }
}
```

All error responses follow this format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Error description",
    "details": { ... } // Optional additional details
  }
}
```

## Database Schema

See `src/db/schema.ts` for the complete database schema.

## Development

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Deploy
npm run deploy
```

## Setup

1. Create a D1 database: `wrangler d1 create print-saas-db`
2. Apply migrations: `wrangler d1 migrations apply print-saas-db`
3. Set secrets: `wrangler secret put RESEND_API_KEY`
4. Configure wrangler.toml with database ID

## Routes Summary

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /:shopSlug/api/auth/request-otp | None | Send OTP email |
| PUT | /:shopSlug/api/auth/resend-otp | None | Resend OTP |
| POST | /:shopSlug/api/auth/verify-otp | None | Verify OTP |
| GET | /:shopSlug/api/order | None | List orders |
| POST | /:shopSlug/api/order | None | Create order |
| GET | /:shopSlug/api/order/[id] | None | Get order |
| PUT | /:shopSlug/api/order/[id]/cancel | None | Cancel order |
| GET | /:shopSlug/api/jobs | None | List jobs |
| GET | /:shopSlug/info | None | Shop info |
| GET | /_internal/health | SuperAdmin | Health check |
| GET | /_internal/settings | SuperAdmin | Get settings |
| PUT | /_internal/settings | SuperAdmin | Update settings |
| GET | /_internal/shops | SuperAdmin | List shops |
| POST | /_internal/shops | SuperAdmin | Create shop |
| GET | /_internal/shops/[id] | SuperAdmin | Get shop |
| PUT | /_internal/shops/[id] | SuperAdmin | Update shop |
| DELETE | /_internal/shops/[id] | SuperAdmin | Delete shop |
| GET | /_internal/analytics | SuperAdmin | Analytics |
| GET | /_internal/users | SuperAdmin | List users |
| POST | /_internal/users | SuperAdmin | Create user |
| GET | /_internal/users/[id] | SuperAdmin | Get user |
| PUT | /_internal/users/[id] | SuperAdmin | Update user |
| DELETE | /_internal/users/[id] | SuperAdmin | Delete user |
| POST | /agent/heartbeat | Agent | Agent heartbeat |
| POST | /agent/jobs/claim | Agent | Claim job |
| PUT | /agent/jobs/[id]/start | Agent | Start job |
| PUT | /agent/jobs/[id]/complete | Agent | Complete job |
| PUT | /agent/jobs/[id]/error | Agent | Report error |