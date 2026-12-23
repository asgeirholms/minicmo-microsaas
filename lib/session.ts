import 'server-only'
import { headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { cache } from 'react'
import type { ToolId } from '@/tools'
import type { Role } from './access'
import { auth } from './auth'
import { getSettings } from './settings'

export type Person = { id: string; email: string; name: string; role: Role; jobTitle: string; phone: string }

export const getPerson = cache(async (): Promise<Person | null> => {
  const asked = await headers() // first, so the build does not need a database
  const found = await auth().api.getSession({ headers: asked })
  if (!found) return null
  const { id, email, name, role, jobTitle, phone } = found.user
  return { id, email, name, role: role === 'admin' ? 'admin' : 'staff', jobTitle, phone }
})

/** Start every page and every server action with one of these three. */
export async function requirePerson() {
  return (await getPerson()) ?? redirect('/sign-in')
}

export async function requireAdmin() {
  const person = await requirePerson()
  return person.role === 'admin' ? person : notFound()
}

export async function requireTool(tool: ToolId) {
  const person = await requirePerson()
  return (await getSettings()).toolsOff.includes(tool) ? notFound() : person
}

/** The same check for API routes. Returns the answer to send when the person may not continue. */
export async function requireToolApi(request: Request, tool: ToolId): Promise<{ person: Person; refused?: never } | { person?: never; refused: Response }> {
  const refuse = (status: number, error: string) => ({ refused: Response.json({ error }, { status }) })
  if (request.headers.get('sec-fetch-site') === 'cross-site') return refuse(403, 'Not allowed from another site.')
  const person = await getPerson()
  if (!person) return refuse(401, 'Please sign in again.')
  if ((await getSettings()).toolsOff.includes(tool)) return refuse(404, 'This tool is turned off.')
  return { person }
}
