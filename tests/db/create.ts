import { execFileSync } from 'node:child_process'
import type { TestProject } from 'vitest/node'
import { mysqlOptions } from '../../lib/db/mysql-options.mjs'

declare module 'vitest' {
  export interface ProvidedContext { databaseUrl: string }
}

/** Makes a fresh, empty test database. */
export default async function create(project: TestProject) {
  const url = project.config.provide.databaseUrl!
  const server = new URL(url)
  const name = server.pathname.slice(1)
  if (name !== 'toolbox_test') throw new Error('Tests only run on the database "toolbox_test".')
  if (url.startsWith('mysql')) {
    server.pathname = '/'
    const { createConnection } = await import('mysql2/promise')
    const connection = await createConnection(mysqlOptions(server.href))
    await connection.query(`drop database if exists ${name}`)
    await connection.query(`create database ${name}`)
    await connection.end()
  } else {
    server.pathname = '/postgres'
    const { default: pg } = await import('pg')
    const client = new pg.Client({ connectionString: server.href })
    await client.connect()
    await client.query(`drop database if exists ${name} with (force)`)
    await client.query(`create database ${name}`)
    await client.end()
  }
  execFileSync('node', ['scripts/migrate.mjs'], { env: { ...process.env, DATABASE_URL: url } })
}
