import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { localDatabase } from './scripts/local-ports.mjs'

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))
const alias = { '@': here('.'), 'server-only': here('./tests/empty.ts') }

// The same database tests run on every database. They use their own "toolbox_test" database, never yours.
const databases = {
  postgres: localDatabase.postgres('toolbox_test'),
  mysql: localDatabase.mysql('toolbox_test'),
  mariadb: localDatabase.mariadb('toolbox_test'),
}

export default defineConfig({
  resolve: { alias },
  test: {
    projects: [
      { resolve: { alias }, test: { name: 'unit', include: ['tests/*.test.{ts,tsx}'] } },
      ...Object.entries(databases).map(([name, url]) => ({
        resolve: { alias },
        test: {
          name,
          include: ['tests/db/*.test.ts'],
          fileParallelism: false,
          setupFiles: ['tests/db/setup.ts'],
          globalSetup: ['tests/db/create.ts'],
          provide: { databaseUrl: url },
          testTimeout: 20_000,
          env: {
            DATABASE_URL: url,
            BETTER_AUTH_SECRET: 'only-for-tests-only-for-tests-only-for-tests',
            SITE_URL: 'https://toolbox.example.com',
            FIRST_ADMIN_EMAIL: 'Anna@brekkacoffee.example',
            COMPANY_EMAIL_DOMAIN: 'brekkacoffee.example',
            RESEND_API_KEY: '',
          },
        },
      })),
    ],
  },
})
