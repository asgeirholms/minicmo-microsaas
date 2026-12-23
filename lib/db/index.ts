import 'server-only'
import { drizzle as drizzleMysql } from 'drizzle-orm/mysql2'
import { drizzle as drizzlePg, type NodePgDatabase } from 'drizzle-orm/node-postgres'
import { createPool } from 'mysql2/promise'
import { Pool } from 'pg'
import { mysqlOptions } from './mysql-options.mjs'
import * as mysqlTables from './schema.mysql'
import * as pgTables from './schema.pg'

/** The address decides the database: postgres://... (such as Neon) or mysql://... (such as Hostinger). */
export const isMysql = () => /^(mysql|mariadb):/.test(process.env.DATABASE_URL ?? '')

/**
 * The tables of the chosen database. Both sets look the same, so the rest of the code uses the Postgres types.
 * Use only what both databases have: no `returning`, no `onConflict...`, no `ilike`.
 */
export const t: typeof pgTables = isMysql() ? (mysqlTables as unknown as typeof pgTables) : pgTables

type Db = NodePgDatabase<typeof pgTables>
const store = globalThis as unknown as { toolboxDb?: { db: Db; close: () => Promise<void> } }

function connect() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is missing. Add your database address to the settings file (.env.local).')
  if (isMysql()) {
    const pool = createPool({ ...mysqlOptions(url), connectionLimit: 5 })
    return { db: drizzleMysql(pool, { schema: mysqlTables, mode: 'default' }) as unknown as Db, close: () => pool.end() }
  }
  const pool = new Pool({ connectionString: url, max: 5 })
  pool.on('error', (e) => console.error('Database connection lost:', e.message)) // the pool opens a new one by itself
  return { db: drizzlePg(pool, { schema: pgTables }), close: () => pool.end() }
}

export const db = () => (store.toolboxDb ??= connect()).db

export async function closeDb() {
  await store.toolboxDb?.close()
  store.toolboxDb = undefined
}
