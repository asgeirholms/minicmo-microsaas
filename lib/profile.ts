import 'server-only'
import { eq } from 'drizzle-orm'
import { db, t } from './db'

/** The details a person may change about themselves. Never their role or email. */
export async function saveProfile(id: string, { name, jobTitle, phone }: { name: string; jobTitle: string; phone: string }) {
  await db().update(t.user).set({ name, jobTitle, phone, updatedAt: new Date() }).where(eq(t.user.id, id))
}
