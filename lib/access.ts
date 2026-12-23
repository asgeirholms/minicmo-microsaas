import 'server-only'
import { randomUUID } from 'node:crypto'
import { asc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db, t } from './db'
import { companyDomain, firstAdminEmail } from './env'
import { getSettings } from './settings'

export type Role = 'admin' | 'staff'
export const emailSchema = z.string().trim().toLowerCase().max(255).pipe(z.email())
export const roleSchema = z.enum(['admin', 'staff'])

/** The one place that decides who may sign in, and as what. Null means no access. */
export async function accessFor(email: string): Promise<{ role: Role; isNew: boolean } | null> {
  const [person] = await db().select().from(t.user).where(eq(t.user.email, email))
  if (person) return person.email === email ? { role: person.role as Role, isNew: false } : null

  if (email === firstAdminEmail()) {
    const [admin] = await db().select({ id: t.user.id }).from(t.user).where(eq(t.user.role, 'admin')).limit(1)
    if (!admin) return { role: 'admin', isNew: true }
  }

  const [removed] = await db().select().from(t.removed).where(eq(t.removed.email, email))
  if (removed) return null

  if (email.includes('+')) return null // jonas+1@ reaches the same mailbox as jonas@, who may have been removed
  const domain = companyDomain()
  if (domain && email.slice(email.lastIndexOf('@') + 1) === domain && (await getSettings()).domainSignIn) return { role: 'staff', isNew: true }
  return null
}

export function listPeople() {
  return db().select().from(t.user).orderBy(asc(t.user.createdAt), asc(t.user.email))
}

/** Adds a person. False when they already have access. */
export async function invite(email: string, role: Role) {
  const find = () => db().select({ id: t.user.id }).from(t.user).where(eq(t.user.email, email))
  const [exists] = await find()
  if (exists) return false
  const now = new Date()
  try {
    await db().transaction(async (tx) => {
      await tx.insert(t.user).values({ id: randomUUID(), email, role, createdAt: now, updatedAt: now })
      await tx.delete(t.removed).where(eq(t.removed.email, email))
    })
  } catch (error) {
    const [added] = await find() // by another admin, at the same moment
    if (added) return false
    throw error
  }
  return true
}

/**
 * Removes a person and ends their sessions at once.
 * All admins are locked first, so two admins who remove each other cannot leave the site without one.
 */
export async function removePerson(byId: string, id: string): Promise<'removed' | 'not-allowed' | 'not-found'> {
  return db().transaction(async (tx) => {
    const admins = await tx.select({ id: t.user.id }).from(t.user).where(eq(t.user.role, 'admin')).orderBy(asc(t.user.id)).for('update')
    if (!admins.some((admin) => admin.id === byId)) return 'not-allowed'
    const [person] = await tx.select().from(t.user).where(eq(t.user.id, id)).for('update')
    if (!person) return 'not-found'
    if (person.id === byId) return 'not-allowed'
    // jonas+work@ and jonas@ are the same mailbox, so both stay out.
    for (const email of new Set([person.email, person.email.replace(/\+.*@/, '@')])) {
      await tx.delete(t.removed).where(eq(t.removed.email, email))
      await tx.insert(t.removed).values({ email, createdAt: new Date() })
    }
    await tx.delete(t.user).where(eq(t.user.id, id)) // the database deletes their sessions with them
    return 'removed'
  })
}
