// The ports of the databases on this computer. Each toolbox needs its own: set LOCAL_PORTS in .env.local.
import { existsSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'

// Takes only this one setting from the file, so the tests never use your keys or your own database.
export const start = process.env.LOCAL_PORTS || (existsSync('.env.local') && parseEnv(readFileSync('.env.local', 'utf8')).LOCAL_PORTS) || '554'
if (!/^[1-5]\d\d$/.test(start)) throw new Error('LOCAL_PORTS in .env.local must be three digits from 100 to 599, such as 555.')

/** The address of a database on this computer. These are not secret. */
export const localDatabase = {
  postgres: (name) => `postgres://postgres:local@127.0.0.1:${start}4/${name}`,
  mysql: (name) => `mysql://root:local@127.0.0.1:${start}5/${name}`,
  mariadb: (name) => `mysql://root:local@127.0.0.1:${start}6/${name}`,
}
