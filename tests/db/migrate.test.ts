import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { sql } from 'drizzle-orm'
import { expect, it } from 'vitest'
import { db, isMysql } from '@/lib/db'

const kind = isMysql() ? 'mysql' : 'pg'
const table = isMysql() ? sql`__drizzle_migrations` : sql`drizzle.__drizzle_migrations`
const last = JSON.parse(readFileSync(`drizzle/${kind}/meta/_journal.json`, 'utf8')).entries.at(-1) as { when: number; tag: string }
const migrate = () => spawnSync('node', ['scripts/migrate.mjs'], { encoding: 'utf8' })

it('stops when a table change would be skipped, and can run again when nothing is missing', async () => {
  expect(migrate()).toMatchObject({ status: 0, stderr: '' })
  // As in a site that made its own, newer table change before this one arrived in an update.
  await db().execute(sql`update ${table} set created_at = ${last.when + 1} where created_at = ${last.when}`)
  try {
    const { status, stdout, stderr } = migrate()
    expect(status).toBe(1)
    expect(stderr).toContain(`drizzle/${kind}/${last.tag}.sql`)
    expect(stdout).not.toContain('up to date')
  } finally {
    await db().execute(sql`update ${table} set created_at = ${last.when} where created_at = ${last.when + 1}`)
  }
  expect(migrate()).toMatchObject({ status: 0, stderr: '' })
})
