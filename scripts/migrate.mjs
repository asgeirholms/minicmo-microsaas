// Creates or updates the tables in the database that DATABASE_URL points to. Safe to run again.
import { readFileSync } from 'node:fs'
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

/**
 * Drizzle skips every change that is older than the newest one in the database, and says nothing.
 * That happens when a site has its own table changes and then gets an update from the template. So stop first.
 */
function stopIfSkipped(name, done) {
  const newest = Math.max(...done)
  const { entries } = JSON.parse(readFileSync(path.join(folder(name), 'meta/_journal.json'), 'utf8'))
  const skipped = entries.filter(({ when }) => when < newest && !done.includes(when))
  if (!skipped.length) return
  console.error(`Stopped, and nothing was changed. These table changes would be skipped, because this database already has a newer one:
${skipped.map(({ tag }) => `  drizzle/${name}/${tag}.sql`).join('\n')}
See "When you bring in an update from the template" in AGENTS.md.`)
  process.exit(1)
}
const noTableYet = (...codes) => (error) => {
  if (codes.includes(error.code)) return [] // a new database
  throw error
}

if (/^(mysql|mariadb):/.test(url)) {
  const { createConnection } = await import('mysql2/promise')
  const { drizzle } = await import('drizzle-orm/mysql2')
  const { migrate } = await import('drizzle-orm/mysql2/migrator')
  const connection = await createConnection(mysqlOptions(url))
  const [done] = await connection.query('select created_at from __drizzle_migrations').catch((error) => [noTableYet('ER_NO_SUCH_TABLE')(error)])
  stopIfSkipped('mysql', done.map((row) => Number(row.created_at)))
  await migrate(drizzle(connection), { migrationsFolder: folder('mysql') })
  await connection.end()
} else {
  const { default: pg } = await import('pg')
  const { drizzle } = await import('drizzle-orm/node-postgres')
  const { migrate } = await import('drizzle-orm/node-postgres/migrator')
  const client = new pg.Client({ connectionString: url })
  await client.connect()
  const done = await client.query('select created_at from drizzle.__drizzle_migrations').then(({ rows }) => rows, noTableYet('42P01', '3F000'))
  stopIfSkipped('pg', done.map((row) => Number(row.created_at)))
  await migrate(drizzle(client), { migrationsFolder: folder('pg') })
  await client.end()
}
console.log('Database tables are up to date.')
