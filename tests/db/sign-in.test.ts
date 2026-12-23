import { eq } from 'drizzle-orm'
import { expect, it } from 'vitest'
import { accessFor, invite, listPeople, removePerson } from '@/lib/access'
import { auth } from '@/lib/auth'
import { db, t } from '@/lib/db'
import { devInbox } from '@/lib/email'
import { getSettings, saveSettings, saveTool } from '@/lib/settings'
import { sendSignInLink, useSignInLink } from '@/lib/sign-in'

const headers = new Headers()
const admin = 'anna@brekkacoffee.example'

async function link(email: string) {
  const before = devInbox().length
  await sendSignInLink(email)
  if (devInbox().length === before) return null
  expect(devInbox()[0].to).toBe(email)
  return new URL(devInbox()[0].text.match(/https:\S+/)![0]).searchParams.get('token')!
}
async function signIn(email: string) {
  const token = await link(email)
  const result = await auth().api.magicLinkVerify({ query: { token: token! }, headers, returnHeaders: true })
  const cookie = result.headers.get('set-cookie')!.split(';')[0]
  return { id: result.response.user.id, session: () => auth().api.getSession({ headers: new Headers({ cookie }) }) }
}

it('lets the first admin in, and only while there is no admin', async () => {
  const anna = await signIn(admin)
  expect((await anna.session())?.user.role).toBe('admin')
  await invite('erik@other.example', 'admin')
  const erik = await signIn('erik@other.example')
  expect(await removePerson(erik.id, anna.id)).toBe('removed')
  expect(await link(admin)).toBeNull()
})

it('gives invited people the role they were invited with', async () => {
  await signIn(admin)
  expect(await invite('maja@other.example', 'staff')).toBe(true)
  expect(await invite('maja@other.example', 'admin')).toBe(false)
  const maja = await signIn('maja@other.example')
  expect((await maja.session())?.user.role).toBe('staff')
  expect((await listPeople()).find((p) => p.id === maja.id)?.lastSignInAt).toBeInstanceOf(Date)
})

it('sends nothing to strangers', async () => {
  expect(await link('stranger@other.example')).toBeNull()
  expect(await db().select().from(t.user)).toHaveLength(0)
})

it('lets the company domain in only when it is switched on, and only the exact domain', async () => {
  await signIn(admin)
  expect(await link('jonas@brekkacoffee.example')).toBeNull()
  await saveSettings({ domainSignIn: true })
  for (const bad of ['jonas@evil-brekkacoffee.example', 'jonas@sub.brekkacoffee.example', 'jonas@brekkacoffee.example.evil.example']) expect(await link(bad)).toBeNull()
  const jonas = await signIn('jonas@brekkacoffee.example')
  expect((await jonas.session())?.user.role).toBe('staff')
})

it('refuses a link when the domain was switched off after it was sent', async () => {
  await signIn(admin)
  await saveSettings({ domainSignIn: true })
  const token = await link('jonas@brekkacoffee.example')
  await saveSettings({ domainSignIn: false })
  expect(await useSignInLink(token!, headers)).toBe(false)
  expect(await listPeople()).toHaveLength(1)
})

it('ends sessions, old links and domain access of a removed person at once', async () => {
  const anna = await signIn(admin)
  await saveSettings({ domainSignIn: true })
  const jonas = await signIn('jonas@brekkacoffee.example')
  const unused = await link('jonas@brekkacoffee.example')
  expect(await jonas.session()).not.toBeNull()
  expect(await removePerson(anna.id, jonas.id)).toBe('removed')
  expect(await jonas.session()).toBeNull()
  expect(await useSignInLink(unused!, headers)).toBe(false)
  expect(await link('jonas@brekkacoffee.example')).toBeNull()
  expect(await link('jonas+1@brekkacoffee.example')).toBeNull()
  await invite('maja+work@brekkacoffee.example', 'staff')
  const maja = (await listPeople()).find((person) => person.email === 'maja+work@brekkacoffee.example')!
  expect(await removePerson(anna.id, maja.id)).toBe('removed')
  expect(await link('maja@brekkacoffee.example')).toBeNull()
  await invite('jonas@brekkacoffee.example', 'staff')
  expect(await (await signIn('jonas@brekkacoffee.example')).session()).not.toBeNull()
})

it('never leaves the site without an admin', async () => {
  const anna = await signIn(admin)
  expect(await removePerson(anna.id, anna.id)).toBe('not-allowed')
  for (let round = 0; round < 5; round++) {
    await invite('erik@other.example', 'admin')
    const erik = (await listPeople()).find((p) => p.email === 'erik@other.example')!
    const now = (await listPeople()).find((p) => p.id !== erik.id)!
    const results = await Promise.all([removePerson(now.id, erik.id), removePerson(erik.id, now.id)])
    expect(results.sort()).toEqual(['not-allowed', 'removed'])
    const left = await listPeople()
    expect(left).toHaveLength(1)
    if (left[0].email === 'erik@other.example') await db().update(t.user).set({ email: `old${round}@other.example` }).where(eq(t.user.id, left[0].id))
  }
})

it('does not let staff remove anyone', async () => {
  const anna = await signIn(admin)
  await invite('maja@other.example', 'staff')
  const maja = await signIn('maja@other.example')
  expect(await removePerson(maja.id, anna.id)).toBe('not-allowed')
})

it('accepts a link once, also when it is used twice at the same moment', async () => {
  const token = await link(admin)
  const tries = await Promise.all(Array.from({ length: 6 }, () => useSignInLink(token!, headers)))
  expect(tries.filter(Boolean)).toHaveLength(1)
  expect(await useSignInLink(token!, headers)).toBe(false)
  expect(await db().select().from(t.session)).toHaveLength(1)
})

it('refuses an expired link and a made-up one', async () => {
  const token = await link(admin)
  const [row] = await db().select().from(t.verification)
  expect(row.identifier).not.toContain(token) // only a hash is stored
  expect(Math.round((row.expiresAt.getTime() - Date.now()) / 60_000)).toBe(15)
  await db().update(t.verification).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(t.verification.id, row.id))
  expect(await useSignInLink(token!, headers)).toBe(false)
  expect(await useSignInLink('made-up', headers)).toBe(false)
})

it('stops sending after five links to one address', async () => {
  for (let i = 0; i < 5; i++) expect(await link(admin)).not.toBeNull()
  for (let i = 0; i < 4; i++) expect(await link(admin)).toBeNull()
  expect(await db().select().from(t.attempt)).toHaveLength(5) // refused tries do not make the wait longer
})

it('adds a person once when two admins invite them at the same moment', async () => {
  const results = await Promise.all([invite('maja@other.example', 'staff'), invite('maja@other.example', 'staff')])
  expect(results.sort()).toEqual([false, true])
})

it('keeps both changes when two admins turn off different tools at the same moment', async () => {
  for (let round = 0; round < 5; round++) {
    await Promise.all([saveTool('post-text', false), saveTool('product-photo', false)])
    expect((await getSettings()).toolsOff.sort()).toEqual(['post-text', 'product-photo'])
    await Promise.all([saveTool('post-text', true), saveTool('product-photo', true)])
    expect((await getSettings()).toolsOff).toEqual([])
  }
})

it('does not mix up look-alike letters in an email', async () => {
  await signIn(admin)
  expect(await accessFor('ánna@brekkacoffee.example')).toBeNull()
})
