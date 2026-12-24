'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { saveDetails as save } from '@/lib/profile'
import { requireTool } from '@/lib/session'

const text = (label: string, max: number) => z.string().trim().max(max, `${label} can have ${max} characters at most.`)
const profile = z.object({
  name: text('Name', 100),
  jobTitle: text('Job title', 100),
  phone: text('Phone', 40).regex(/^[\d +().-]*$/, 'Phone can only have numbers, spaces and + ( ) . -'),
  email: text('Email', 255).pipe(z.email('Enter an email address, such as name@company.com.')),
})

export async function saveDetails(brandId: string, _: { message: string; ok: boolean }, form: FormData) {
  const { person, brand } = await requireTool('signature', String(brandId))
  const details = profile.safeParse(Object.fromEntries(form))
  if (!details.success) return { ok: false, message: details.error.issues[0].message }
  await save(person.id, brand.id, details.data)
  revalidatePath('/', 'layout') // the header and the staff list show the name
  return { ok: true, message: 'Saved' }
}
