import 'server-only'
import { and, eq } from 'drizzle-orm'
import { db, t } from './db'
import type { Person } from './session'
import type { SignaturePerson } from './signature'

/** What stands in a person's signature for one brand. Until they save it there, it starts from what they saved last. */
export async function getDetails(person: Person, brand: string): Promise<SignaturePerson> {
  const [own] = await db().select().from(t.brandDetails).where(and(eq(t.brandDetails.userId, person.id), eq(t.brandDetails.brand, brand)))
  const { jobTitle, phone, email } = own ?? person
  return { name: person.name, jobTitle, phone, email }
}

/** The details a person may change about themselves. Never their role or the email they sign in with. */
export async function saveDetails(userId: string, brand: string, { name, jobTitle, phone, email }: SignaturePerson) {
  await db().transaction(async (tx) => {
    // This also locks the person, so two saves at the same moment wait for each other.
    await tx.update(t.user).set({ name, jobTitle, phone, updatedAt: new Date() }).where(eq(t.user.id, userId))
    await tx.delete(t.brandDetails).where(and(eq(t.brandDetails.userId, userId), eq(t.brandDetails.brand, brand)))
    await tx.insert(t.brandDetails).values({ userId, brand, jobTitle, phone, email })
  })
}
