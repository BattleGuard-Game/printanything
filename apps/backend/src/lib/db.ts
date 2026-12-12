// Cloudflare D1 Database access layer
// The D1 database is exposed as a binding named "PRINT_DB" (see wrangler.toml)

// ---------------------------------------------------------------------------
// Types for Cloudflare D1 results
// ---------------------------------------------------------------------------

// Note: D1Result is available globally in Cloudflare Workers runtime
// The meta object contains: rows_affected, changes, iteration_count
// TypeScript definitions are in @cloudflare/workers-types

// ---------------------------------------------------------------------------
// Database client class
// ---------------------------------------------------------------------------

export class D1Client {
  private db: D1Database;

  constructor(database: D1Database) {
    this.db = database;
  }

  async query<T = unknown>(sql: string, params?: unknown[]): Promise<T[]> {
    const result = await this.db.prepare(sql).bind(...(params || [])).all<T>();
    return (result.results as T[]) || [];
  }

  async first<T = unknown>(sql: string, params?: unknown[]): Promise<T | null> {
    const result = await this.db.prepare(sql).bind(...(params || [])).first<T>();
    return result ?? null;
  }

  async run(sql: string, params?: unknown[]): Promise<D1Result> {
    return this.db.prepare(sql).bind(...(params || [])).run();
  }
}

/**
 * Get a D1Client instance from the worker context
 * @param db - Cloudflare D1 database binding (PRINT_DB)
 */
export function d1Client(db: D1Database): D1Client {
  return new D1Client(db);
}

/**
 * Direct database access helper for Cloudflare Workers
 * Usage: const result = await dbQuery('SELECT * FROM shops WHERE slug = ?', [slug]);
 */
export async function dbQuery<T = unknown>(sql: string, params: unknown[] = []): Promise<T[]> {
  const db = (globalThis as any).PRINT_DB as D1Database;
  if (!db) {
    console.warn('PRINT_DB not available - running in dev mode?');
    return [];
  }
  const result = await db.prepare(sql).bind(...params).all<T>();
  return (result.results as T[]) || [];
}