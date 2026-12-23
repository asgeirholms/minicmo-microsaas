// Creates or updates the tables in the database that DATABASE_URL points to. Safe to run again.
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { mysqlOptions } from '../lib/db/mysql-options.mjs'

try { process.loadEnvFile('.env.local') } catch {} // hosts set their settings themselves
const url = process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL is missing. Add your database address to .env.local first.')
  process.exit(1)
}
const folder = (name) => path.join(path.dirname(fileURLToPath(import.meta.url)), '../drizzle', name)

if (/^(mysql|mariadb):/.test(url)) {
  const { createConnection } = await import('mysql2/promise')
  const { drizzle } = await import('drizzle-orm/mysql2')
  const { migrate } = await import('drizzle-orm/mysql2/migrator')
  const connection = await createConnection(mysqlOptions(url))
  await migrate(drizzle(connection), { migrationsFolder: folder('mysql') })
  await connection.end()
} else {
  const { default: pg } = await import('pg')
  const { drizzle } = await import('drizzle-orm/node-postgres')
  const { migrate } = await import('drizzle-orm/node-postgres/migrator')
  const client = new pg.Client({ connectionString: url })
  await client.connect()
  await migrate(drizzle(client), { migrationsFolder: folder('pg') })
  await client.end()
}
console.log('Database tables are up to date.')
