import { expect, it } from 'vitest'
import { invite, listPeople, removePerson } from '@/lib/access'
import { db, t } from '@/lib/db'
import { getDetails, saveDetails } from '@/lib/profile'
import type { Person } from '@/lib/session'

const person = async (email: string) => {
  const found = (await listPeople()).find((p) => p.email === email)!
  return { ...found, role: found.role as Person['role'] }
}
const flour = { name: 'Lára Berg', jobTitle: 'Owner', phone: '555 1000', email: 'hello@flour.example' }
const stone = { name: 'Lára Berg', jobTitle: 'Stonemason', phone: '555 2000', email: 'post@stone.example' }

it('keeps the signature of each brand apart, and starts a new one from what was saved last', async () => {
  await invite('lara@other.example', 'admin')
  expect(await getDetails(await person('lara@other.example'), 'flour')).toEqual({ name: '', jobTitle: '', phone: '', email: 'lara@other.example' })
  await saveDetails((await person('lara@other.example')).id, 'flour', flour)
  expect(await getDetails(await person('lara@other.example'), 'stone')).toEqual({ ...flour, email: 'lara@other.example' })
  await saveDetails((await person('lara@other.example')).id, 'stone', stone)
  await saveDetails((await person('lara@other.example')).id, 'stone', { ...stone, phone: '555 3000' })
  const lara = await person('lara@other.example')
  expect(await getDetails(lara, 'flour')).toEqual(flour)
  expect(await getDetails(lara, 'stone')).toEqual({ ...stone, phone: '555 3000' })
  expect(lara.email).toBe('lara@other.example') // the address to sign in with never changes
})

it('survives two saves at the same moment, and goes away with the person', async () => {
  await invite('lara@other.example', 'admin')
  await invite('jon@other.example', 'staff')
  const [lara, jon] = [await person('lara@other.example'), await person('jon@other.example')]
  await Promise.all([saveDetails(jon.id, 'flour', flour), saveDetails(jon.id, 'flour', stone), saveDetails(jon.id, 'stone', stone)])
  expect(await db().select().from(t.brandDetails)).toHaveLength(2)
  expect(await removePerson(lara.id, jon.id)).toBe('removed')
  expect(await db().select().from(t.brandDetails)).toEqual([])
})
