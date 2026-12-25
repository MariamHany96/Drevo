import { AsyncLocalStorage } from 'node:async_hooks';
import fs from 'node:fs';
import path from 'node:path';
import { env } from '../config/env.ts';

/**
 * Database access.
 *  - Deployed: PostgreSQL through node-postgres (DATABASE_URL).
 *  - Local and tests: PGlite, which is PostgreSQL compiled to WebAssembly, so the same
 *    SQL, constraints and migrations run with nothing to install.
 *
 * `db.prepare(sql)` accepts `?` or `@name` placeholders. Inside `withTransaction` every
 * query made by nested code automatically uses the same transaction.
 */
export interface QueryResult { rows: any[]; changes: number }
interface Runner { query(sql: string, params: any[]): Promise<QueryResult> }
interface Backend extends Runner {
  transaction<T>(fn: (tx: Runner) => Promise<T>): Promise<T>;
  script(sql: string): Promise<void>;
  close(): Promise<void>;
}
interface TxContext { runner: Runner; afterCommit: Array<() => void | Promise<void>> }

const als = new AsyncLocalStorage<TxContext>();
let backendPromise: Promise<Backend> | null = null;

const toNumber = (v: string | null) => (v === null ? null : Number(v));
const toIso = (v: string | null) => (v === null ? null : new Date(v.includes('T') ? v : v.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00')).toISOString());
const asIs = (v: string | null) => v;
// int8, numeric -> number; timestamptz -> ISO string; json/jsonb stay as text for JSON.parse
const PARSERS: Record<number, (v: any) => any> = { 20: toNumber, 1700: toNumber, 1184: toIso, 114: asIs, 3802: asIs };

async function createPostgres(): Promise<Backend> {
  const { default: pg } = await import('pg');
  const types = { getTypeParser: (oid: number, format?: any) => PARSERS[oid] ?? pg.types.getTypeParser(oid, format) };
  const pool = new pg.Pool({
    connectionString: env.DATABASE_URL,
    max: env.DATABASE_POOL_MAX,
    ssl: env.DATABASE_SSL ? { rejectUnauthorized: true } : undefined,
    types: types as any,
  });
  pool.on('error', (err) => console.error('[db] idle client error', err.message));
  const wrap = (c: any): Runner => ({
    query: async (sql, params) => {
      const r = await c.query(sql, params);
      return { rows: r.rows ?? [], changes: r.rowCount ?? 0 };
    },
  });
  return {
    ...wrap(pool),
    transaction: async (fn) => {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const out = await fn(wrap(client));
        await client.query('COMMIT');
        return out;
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },
    script: async (sql) => { await pool.query(sql); },
    close: () => pool.end(),
  };
}

async function createEmbedded(): Promise<Backend> {
  const { PGlite } = await import('@electric-sql/pglite');
  const { btree_gist } = await import('@electric-sql/pglite/contrib/btree_gist');
  const memory = env.PGLITE_DIR === 'memory';
  if (!memory) fs.mkdirSync(path.dirname(path.resolve(env.PGLITE_DIR)), { recursive: true });
  const lite = await PGlite.create(memory ? undefined : path.resolve(env.PGLITE_DIR), {
    extensions: { btree_gist },
    parsers: PARSERS as any,
  });
  const wrap = (c: any): Runner => ({
    query: async (sql, params) => {
      const r = await c.query(sql, params);
      return { rows: r.rows ?? [], changes: r.affectedRows ?? 0 };
    },
  });
  return {
    ...wrap(lite),
    transaction: (fn) => lite.transaction((tx) => fn(wrap(tx))) as Promise<any>,
    script: async (sql) => { await lite.exec(sql); },
    close: () => lite.close(),
  };
}

function backend(): Promise<Backend> {
  backendPromise ??= env.DATABASE_URL ? createPostgres() : createEmbedded();
  return backendPromise;
}

const compiled = new Map<string, { sql: string; names: string[] | null }>();
/** Rewrites `?` and `@name` to `$1…`, ignoring quoted text. */
export function compile(sql: string): { sql: string; names: string[] | null } {
  const hit = compiled.get(sql);
  if (hit) return hit;
  const names: string[] = [];
  let n = 0;
  let named = false;
  const out = sql.replace(/'(?:[^']|'')*'|"(?:[^"]|"")*"|--[^\n]*|\?|@([a-zA-Z_]\w*)/g, (m, name) => {
    if (m === '?') return `$${++n}`;
    if (name === undefined) return m;
    named = true;
    let i = names.indexOf(name);
    if (i < 0) i = names.push(name) - 1;
    return `$${i + 1}`;
  });
  const result = { sql: out, names: named ? names : null };
  if (compiled.size < 2000) compiled.set(sql, result);
  return result;
}

async function execute(source: string, args: any[]): Promise<QueryResult> {
  const { sql, names } = compile(source);
  const params = names
    ? names.map((k) => {
        if (!args[0] || !(k in args[0])) throw new Error(`Missing SQL parameter @${k}`);
        return args[0][k] ?? null;
      })
    : args.map((a) => a ?? null);
  const ctx = als.getStore();
  return (ctx ? ctx.runner : await backend()).query(sql, params);
}

export const db = {
  prepare(sql: string) {
    return {
      get: async (...args: any[]): Promise<any> => (await execute(sql, args)).rows[0],
      all: async (...args: any[]): Promise<any[]> => (await execute(sql, args)).rows,
      run: async (...args: any[]): Promise<{ changes: number }> => ({ changes: (await execute(sql, args)).changes }),
    };
  },
  script: async (sql: string) => (await backend()).script(sql),
};

export async function withTransaction<T>(fn: () => Promise<T>): Promise<T> {
  if (als.getStore()) return fn();
  const b = await backend();
  let hooks: TxContext['afterCommit'] = [];
  let result: T;
  for (let attempt = 1; ; attempt++) {
    hooks = [];
    try {
      result = await b.transaction((runner) => als.run({ runner, afterCommit: hooks }, fn));
      break;
    } catch (err: any) {
      // PostgreSQL cancelled one of two transactions that blocked each other. Nothing was saved, so trying again is safe.
      if (!['40P01', '40001'].includes(err?.code) || attempt >= 3) throw err;
    }
  }
  for (const hook of hooks) {
    try { await hook(); } catch (err) { console.error('[db] after-commit hook failed', err); }
  }
  return result;
}

/** Runs after the current transaction commits, or straight away outside one. */
export function afterCommit(fn: () => void | Promise<void>): void {
  const ctx = als.getStore();
  if (ctx) ctx.afterCommit.push(fn);
  else void Promise.resolve().then(fn).catch((err) => console.error('[db] hook failed', err));
}

/** Serialises work on one subject (for example one instructor) until the transaction ends. */
export async function lock(key: string): Promise<void> {
  if (!als.getStore()) throw new Error('lock() must run inside withTransaction()');
  await db.prepare('SELECT pg_advisory_xact_lock(hashtextextended(?, 0))').get(key);
}

export async function closeDatabase(): Promise<void> {
  if (!backendPromise) return;
  const b = await backendPromise;
  backendPromise = null;
  await b.close();
}

export const isUniqueViolation = (e: any) => e?.code === '23505';
export const isOverlapViolation = (e: any) => e?.code === '23P01';
export const isForeignKeyViolation = (e: any) => e?.code === '23503';
export const isCheckViolation = (e: any) => e?.code === '23514';
