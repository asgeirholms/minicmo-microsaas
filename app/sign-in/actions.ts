'use server'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { emailSchema } from '@/lib/access'
import { auth } from '@/lib/auth'
import { withinLimit } from '@/lib/rate-limit'
import { sendSignInLink, useSignInLink } from '@/lib/sign-in'

export type SignInState = { step: 'ask' | 'sent'; email: string; error?: string }

export async function requestLink(_: SignInState, form: FormData): Promise<SignInState> {
  const typed = String(form.get('email') ?? '')
  const email = emailSchema.safeParse(typed)
  if (!email.success) return { step: 'ask', email: typed.slice(0, 255), error: 'Enter an email address, such as name@company.com.' }
  const h = await headers()
  const address = h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',').at(-1)?.trim() ?? 'unknown'
  // Runs after the answer is sent. So neither the words nor the waiting time shows who has access.
  after(async () => {
    try {
      if (await withinLimit(`address:${address}`, 30, 15)) await sendSignInLink(email.data)
    } catch (error) {
      console.error('Could not send a sign-in link:', error)
    }
  })
  return { step: 'sent', email: email.data }
}

export async function confirmLink(_: { failed: boolean }, form: FormData) {
  const token = String(form.get('token') ?? '')
  if (!token || token.length > 200 || !(await useSignInLink(token, await headers()))) return { failed: true }
  redirect('/')
}

export async function signOut() {
  await auth().api.signOut({ headers: await headers() })
  redirect('/sign-in')
}
