import { randomUUID } from 'node:crypto'
import { expect, it, vi } from 'vitest'
import { invite, listPeople } from '@/lib/access'
import { AiLimitReached, aiUsedThisMonth, monthStart, withAiLimit } from '@/lib/ai-limit'
import { db, t } from '@/lib/db'
import { getSettings, saveSettings } from '@/lib/settings'

async function person() {
  await invite('maja@other.example', 'staff')
  return (await listPeople())[0].id
}

it('stops calls at the limit, also when many start at once', async () => {
  const id = await person()
  await saveSettings({ aiMonthlyLimit: 3 })
  const call = vi.fn(async () => 'text')
  const results = await Promise.allSettled(Array.from({ length: 10 }, () => withAiLimit(id, 'post-text', call)))
  expect(call).toHaveBeenCalledTimes(3)
  expect(results.filter((r) => r.status === 'rejected' && r.reason instanceof AiLimitReached)).toHaveLength(7)
  expect(await aiUsedThisMonth()).toBe(3)
})

it('does not count failed calls', async () => {
  const id = await person()
  await saveSettings({ aiMonthlyLimit: 1 })
  await expect(withAiLimit(id, 'post-text', async () => { throw new Error('busy') })).rejects.toThrow('busy')
  expect(await aiUsedThisMonth()).toBe(0)
  await expect(withAiLimit(id, 'post-text', async () => 'ok')).resolves.toBe('ok')
})

it('does not count last month or calls that got stuck', async () => {
  const id = await person()
  const add = (status: string, createdAt: Date) => db().insert(t.aiUse).values({ id: randomUUID(), userId: id, tool: 'post-text', status, createdAt })
  await add('ok', new Date(monthStart().getTime() - 1))
  await add('running', new Date(Date.now() - 11 * 60_000))
  expect(await aiUsedThisMonth()).toBe(0)
  await add('ok', new Date())
  expect(await aiUsedThisMonth()).toBe(1)
})

it('makes one settings row when many visitors arrive first', async () => {
  const all = await Promise.all(Array.from({ length: 8 }, getSettings))
  expect(new Set(all.map((s) => JSON.stringify(s))).size).toBe(1)
  expect(await db().select().from(t.settings)).toHaveLength(1)
})
