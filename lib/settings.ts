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

export async function saveSettings(change: Partial<Omit<Settings, 'toolsOff'>>) {
  await getSettings()
  await db().update(t.settings).set(change).where(eq(t.settings.id, 1))
}

/** Locks the row first, so two admins who change different tools at the same moment do not undo each other. */
export async function saveTool(id: ToolId, on: boolean) {
  await getSettings()
  await db().transaction(async (tx) => {
    const [row] = await tx.select({ toolsOff: t.settings.toolsOff }).from(t.settings).where(eq(t.settings.id, 1)).for('update')
    const others = (JSON.parse(row.toolsOff) as unknown[]).filter((tool) => isToolId(tool) && tool !== id)
    await tx.update(t.settings).set({ toolsOff: JSON.stringify(on ? others : [...others, id]) }).where(eq(t.settings.id, 1))
  })
}
