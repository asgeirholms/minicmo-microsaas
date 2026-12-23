import 'server-only'
import { isAPIError } from 'better-auth/api'
import { accessFor } from './access'
import { auth } from './auth'
import { withinLimit } from './rate-limit'

/** Emails a link if this address has access. The visitor always sees the same answer, so this returns nothing. */
export async function sendSignInLink(email: string) {
  if (!(await withinLimit(`email:${email}`, 5, 15))) return
  if (!(await accessFor(email))) return
  await auth().api.signInMagicLink({ body: { email }, headers: new Headers() })
}

/** Uses up the link and signs the person in. False when the link is used, expired or no longer allowed. */
export async function useSignInLink(token: string, headers: Headers) {
  try {
    await auth().api.magicLinkVerify({ query: { token }, headers })
    return true
  } catch (error) {
    if (isAPIError(error)) return false
    throw error
  }
}
