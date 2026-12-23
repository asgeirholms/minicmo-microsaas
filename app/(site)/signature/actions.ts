'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { saveProfile } from '@/lib/profile'
import { requireTool } from '@/lib/session'

const text = (label: string, max: number) => z.string().trim().max(max, `${label} can have ${max} characters at most.`)
const profile = z.object({
  name: text('Name', 100),
  jobTitle: text('Job title', 100),
  phone: text('Phone', 40).regex(/^[\d +().-]*$/, 'Phone can only have numbers, spaces and + ( ) . -'),
})

export async function saveDetails(_: { message: string; ok: boolean }, form: FormData) {
  const person = await requireTool('signature')
  const details = profile.safeParse(Object.fromEntries(form))
  if (!details.success) return { ok: false, message: details.error.issues[0].message }
  await saveProfile(person.id, details.data)
  revalidatePath('/', 'layout') // the header and the staff list show the name
  return { ok: true, message: 'Saved' }
}
