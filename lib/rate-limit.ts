import 'server-only'
import { createHash, randomUUID } from 'node:crypto'
import { and, count, eq, gt, lt } from 'drizzle-orm'
import { db, t } from './db'

/**
 * Counts this try and says whether it is still within the limit. Kept in the database, so it works on every host.
 * Refused tries do not count. Otherwise a stranger could keep someone locked out by asking again and again.
 */
export async function withinLimit(what: string, max: number, minutes: number) {
  const key = createHash('sha256').update(`${process.env.BETTER_AUTH_SECRET}:${what}`).digest('hex') // no plain emails or addresses
  const now = Date.now()
  const id = randomUUID()
  await db().insert(t.attempt).values({ id, key, createdAt: new Date(now) })
  const [row] = await db().select({ n: count() }).from(t.attempt).where(and(eq(t.attempt.key, key), gt(t.attempt.createdAt, new Date(now - minutes * 60_000))))
  if (Math.random() < 0.02) await db().delete(t.attempt).where(lt(t.attempt.createdAt, new Date(now - 86_400_000)))
  if (Number(row.n) <= max) return true
  await db().delete(t.attempt).where(eq(t.attempt.id, id))
  return false
}
