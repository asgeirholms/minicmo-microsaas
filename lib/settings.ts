import 'server-only'
import { eq } from 'drizzle-orm'
import { isToolId, type ToolId } from '@/tools'
import { db, t } from './db'

export type Settings = { toolsOff: ToolId[]; domainSignIn: boolean; aiMonthlyLimit: number }
const start = { id: 1, toolsOff: '[]', domainSignIn: false, aiMonthlyLimit: 200 }

export async function getSettings(): Promise<Settings> {
  const find = () => db().select().from(t.settings).where(eq(t.settings.id, 1))
  let [row] = await find()
  if (!row) {
    // Two visitors can get here at the same moment. Then one insert fails and both read the same row.
    await db().insert(t.settings).values(start).catch(() => {})
    ;[row] = await find()
  }
  return { ...row, toolsOff: (JSON.parse(row.toolsOff) as unknown[]).filter(isToolId) }
}

export async function saveSettings(change: Partial<Settings>) {
  await getSettings()
  const { toolsOff, ...rest } = change
  await db().update(t.settings).set({ ...rest, ...(toolsOff && { toolsOff: JSON.stringify(toolsOff) }) }).where(eq(t.settings.id, 1))
}
