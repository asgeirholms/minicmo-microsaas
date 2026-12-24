import { afterAll, beforeEach } from 'vitest'
import { closeDb, db, t } from '@/lib/db'

beforeEach(async () => {
  for (const table of [t.brandDetails, t.aiUse, t.session, t.account, t.user, t.verification, t.removed, t.settings, t.attempt]) await db().delete(table)
  ;(globalThis as { toolboxInbox?: unknown }).toolboxInbox = []
})
afterAll(closeDb)
