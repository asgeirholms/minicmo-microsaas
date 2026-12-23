import 'server-only'
import { randomUUID } from 'node:crypto'
import { and, count, eq, gte, ne, or } from 'drizzle-orm'
import type { ToolId } from '@/tools'
import { db, t } from './db'
import { getSettings } from './settings'

const STUCK_MS = 10 * 60_000 // a call that never reported back stops counting after this long

export const monthStart = (now = new Date()) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))

function counted(now: Date) {
  const stillRunning = and(eq(t.aiUse.status, 'running'), gte(t.aiUse.createdAt, new Date(now.getTime() - STUCK_MS)))
  return and(gte(t.aiUse.createdAt, monthStart(now)), or(eq(t.aiUse.status, 'ok'), stillRunning))
}

export async function aiUsedThisMonth(now = new Date()) {
  const [row] = await db().select({ n: count() }).from(t.aiUse).where(counted(now))
  return Number(row.n)
}

/** Takes one place in the monthly limit BEFORE the call. Null means the limit is reached. */
async function reserve(userId: string, tool: ToolId) {
  await getSettings() // makes sure the row to lock exists
  return db().transaction(async (tx) => {
    const [row] = await tx.select({ limit: t.settings.aiMonthlyLimit }).from(t.settings).where(eq(t.settings.id, 1)).for('update')
    const now = new Date()
    const [used] = await tx.select({ n: count() }).from(t.aiUse).where(counted(now))
    if (Number(used.n) >= row.limit) return null
    const id = randomUUID()
    await tx.insert(t.aiUse).values({ id, userId, tool, status: 'running', createdAt: now })
    return id
  })
}

export class AiLimitReached extends Error {}

/** Every AI call goes through here. It counts calls that worked. Failed calls do not count. */
export async function withAiLimit<T>(userId: string, tool: ToolId, call: () => Promise<T>): Promise<T> {
  const id = await reserve(userId, tool)
  if (!id) throw new AiLimitReached()
  const finish = (status: 'ok' | 'failed') => db().update(t.aiUse).set({ status }).where(and(eq(t.aiUse.id, id), ne(t.aiUse.status, 'ok')))
  try {
    const result = await call()
    await finish('ok').catch((e) => console.error('Could not save AI use:', e.message)) // it still counts for 10 minutes
    return result
  } catch (error) {
    await finish('failed').catch(() => {})
    throw error
  }
}
