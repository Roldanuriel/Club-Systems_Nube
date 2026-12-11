import pg, { type PoolClient, type QueryResult } from 'pg';
const {
  Pool
} = pg;
type QueryParams = Array<unknown>;
import { normalizeRows, normalizeSql, normalizeError } from './compatibilidad-sql';

function asString(value: unknown) {
  if (value === undefined || value === null) return undefined;
  const text = String(value);
  return text;
}

function safeDbError(error: unknown) {
  const err = error as Record<string, unknown> | undefined;
  const code = typeof err?.code === 'string' ? err.code : undefined;
  const message = error instanceof Error ? error.message : String(error);
  // Never include password/connection string.
  return { code, message };
}

class PgConnection {
  constructor(private readonly client: PoolClient | pg.Pool) {}
  async execute<T = unknown>(sql: string, params: QueryParams = []): Promise<[T, unknown[]]> {
    try {
      const result: QueryResult = await this.client.query(normalizeSql(sql), params);
      const rows = normalizeRows(result.rows || []);
      if (result.command === 'SELECT' || result.command === 'SHOW') return [rows as T, []];
      const insertId = Number((rows[0] as Record<string, unknown> | undefined)?.id || 0);
      return [{
        insertId,
        affectedRows: result.rowCount || 0
      } as T, []];
    } catch (error) {
      throw normalizeError(error);
    }
  }
  query<T = unknown>(sql: string, params: QueryParams = []) {
    return this.execute<T>(sql, params);
  }
}
let pool: pg.Pool | undefined;
let compatibilityPool: PgConnection | undefined;
function databasePool() {
  if (pool && compatibilityPool) return {
    pool,
    compatibilityPool
  };
  const config = useRuntimeConfig();
  const password = asString(config.databasePassword);
  pool = new Pool({
    host: asString(config.databaseHost) || '127.0.0.1',
    port: Number(config.databasePort),
    user: asString(config.databaseUser) || 'postgres',
    // pg requires password as string. Nitro/destr can coerce numeric env values to numbers.
    password: password === undefined ? undefined : password,
    database: asString(config.databaseName) || 'SIAE',
    max: 10,
    ssl: config.databaseSslCa ? {
      ca: asString(config.databaseSslCa),
      rejectUnauthorized: true
    } : undefined
  });
  pool.on('error', (error) => {
    console.error('[db] pool error', safeDbError(error));
  });
  compatibilityPool = new PgConnection(pool);
  return {
    pool,
    compatibilityPool
  };
}
export function db() {
  return databasePool().compatibilityPool;
}
export async function transaction<T>(work: (connection: PgConnection) => Promise<T>) {
  const client = await databasePool().pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(new PgConnection(client));
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
