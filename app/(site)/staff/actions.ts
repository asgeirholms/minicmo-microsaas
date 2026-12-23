'use server'
import { revalidatePath } from 'next/cache'
import { emailSchema, invite, removePerson, roleSchema } from '@/lib/access'
import { getBrand } from '@/lib/brand'
import { buttonEmail, sendEmail } from '@/lib/email'
import { siteUrl } from '@/lib/env'
import { requireAdmin } from '@/lib/session'
import { saveSettings } from '@/lib/settings'

export type InviteState = { email: string; role: string; message: string; ok: boolean }

export async function invitePerson(_: InviteState, form: FormData): Promise<InviteState> {
  await requireAdmin()
  const typed = String(form.get('email') ?? '').slice(0, 255)
  const email = emailSchema.safeParse(typed)
  const role = roleSchema.safeParse(form.get('role'))
  const same = { email: typed, role: role.data ?? 'staff' } // keeps what was filled in
  if (!email.success || !role.success) return { ...same, ok: false, message: 'Enter an email address, such as name@company.com.' }
  if (!(await invite(email.data, role.data))) return { ...same, ok: false, message: `${email.data} already has access.` }
  revalidatePath('/staff')
  const brand = await getBrand()
  try {
    await sendEmail(
      buttonEmail(email.data, brand, {
        subject: `You can now use the ${brand.name} toolbox`,
        text: `You have been given access to the ${brand.name} toolbox. Open it and enter this email address (${email.data}) to get a sign-in link.`,
        button: 'Open the toolbox',
        url: `${siteUrl()}/sign-in`,
      }),
    )
  } catch (error) {
    console.error('Could not send an invite:', error)
    return { email: '', role: 'staff', ok: false, message: `${email.data} now has access, but the email could not be sent. Send them the address of this site yourself.` }
  }
  return { email: '', role: 'staff', ok: true, message: `Invite sent to ${email.data}.` }
}

export async function remove(id: string): Promise<string | null> {
  const admin = await requireAdmin()
  const result = await removePerson(admin.id, String(id))
  revalidatePath('/staff')
  return result === 'not-allowed' ? 'You cannot remove this person.' : null
}

export async function setDomainSignIn(_: string, on: boolean) {
  await requireAdmin()
  await saveSettings({ domainSignIn: on === true })
}
