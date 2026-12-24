import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { POST as postText } from '@/app/api/post-text/route'
import { POST as productPhoto } from '@/app/api/product-photo/route'
import { invite, listPeople } from '@/lib/access'
import { aiStatus } from '@/lib/ai'
import { aiUsedThisMonth } from '@/lib/ai-limit'
import type { Person } from '@/lib/session'
import { saveSettings } from '@/lib/settings'
import { brand } from '../any-brand'

const KEY = 'secret-test-key'
let person: Person
vi.mock('@/lib/session', () => ({
  requireToolApi: async () => ({ person }),
  brandOf: async (_: unknown, id: string) => (await import('@/lib/brand')).getBrand(id),
}))

// A pretend Google on this computer. Nothing here reaches the real service.
let calls = 0
let answer: { status: number; body: unknown }
const server = createServer((request, response) => {
  calls++
  request.resume().on('end', () => response.writeHead(answer.status, { 'Content-Type': 'application/json' }).end(JSON.stringify(answer.body)))
})
const parts = (list: unknown[], finishReason = 'STOP') => ({ status: 200, body: { candidates: [{ content: { parts: list }, finishReason }] } })
const goodText = parts([{ text: '{"Facebook":"Hello"}' }])
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(40)])
const goodPhoto = parts([{ inlineData: { mimeType: 'image/jpeg', data: jpeg.toString('base64') } }])

const post = (body: unknown) => new Request('https://toolbox.example.com/api', { method: 'POST', body: JSON.stringify(body) })
const text = (change = {}) => postText(post({ brand: brand.id, news: 'Fresh roast on Saturday', places: ['Facebook'], ...change }))
const photo = (change = {}) => productPhoto(post({ photo: `data:image/jpeg;base64,${jpeg.toString('base64')}`, scene: 'kitchen', mood: 'warm', shape: 'square', ...change }))

beforeAll(() => new Promise<void>((done) => void server.listen(0, '127.0.0.1', done)))
afterAll(() => {
  vi.unstubAllEnvs()
  server.closeAllConnections()
  server.close()
})
const log = vi.spyOn(console, 'error').mockImplementation(() => {})
beforeEach(async () => {
  calls = 0
  answer = goodText
  log.mockClear()
  vi.stubEnv('GEMINI_API_KEY', KEY)
  vi.stubEnv('GEMINI_BASE_URL', `http://127.0.0.1:${(server.address() as AddressInfo).port}`)
  await invite('maja@other.example', 'staff')
  const [{ id, email, name }] = await listPeople()
  person = { id, email, name, role: 'staff', jobTitle: '', phone: '' }
})

it('writes text and makes a photo, and counts both', async () => {
  expect(await (await text()).json()).toEqual({ texts: { Facebook: 'Hello' } })
  answer = goodPhoto
  const made = await photo()
  expect(made.headers.get('content-type')).toBe('image/jpeg')
  expect(Buffer.from(await made.arrayBuffer())).toEqual(jpeg)
  expect(await aiUsedThisMonth()).toBe(2)
  expect((await aiStatus('staff')).left).toBe('198 of 200 AI results left this month, for everyone together.')
})

it('stops at the limit before Google is asked, also when many ask at once', async () => {
  await saveSettings({ aiMonthlyLimit: 2 })
  const answers = await Promise.all(Array.from({ length: 6 }, () => text()))
  expect(answers.filter((a) => a.ok)).toHaveLength(2)
  expect(calls).toBe(2)
  answer = goodPhoto
  const refused = await photo()
  expect(refused.status).toBe(429)
  expect((await refused.json()).code).toBe('limit')
  expect(calls).toBe(2)
  expect((await aiStatus('staff')).problem).toContain('Ask your admin')
  expect((await aiStatus('admin')).problem).toContain('Settings')
})

it('does not count calls that gave nothing', async () => {
  await saveSettings({ aiMonthlyLimit: 1 })
  const bad: [typeof answer, string][] = [
    [{ status: 503, body: { error: { message: 'overloaded' } } }, 'busy'],
    [{ status: 200, body: { promptFeedback: { blockReason: 'SAFETY' } } }, 'blocked'],
    [parts([]), 'failed'],
    [parts([{ text: '{}' }]), 'failed'],
  ]
  for (const [reply, code] of bad) {
    answer = reply
    expect((await (await text()).json()).code).toBe(code)
    expect((await (await photo()).json()).code).toBe(code)
  }
  expect(calls).toBe(8)
  expect(await aiUsedThisMonth()).toBe(0)
  answer = goodText
  expect((await text()).status).toBe(200)
})

it('refuses wrong input before anything is counted or sent', async () => {
  const svg = `data:image/png;base64,${Buffer.from('<svg></svg>').toString('base64')}`
  const wrong = [text({ news: '  ' }), text({ news: 'a'.repeat(1001) }), text({ places: [] }), text({ places: ['Elsewhere'] }), text({ brand: 'nope' }), text({ brand: undefined }), photo({ photo: svg }), photo({ photo: 'https://other.example/a.jpg' }), photo({ scene: 'nowhere' }), photo({ mood: 'constructor' }), photo({ shape: '1:1' })]
  for (const response of await Promise.all(wrong)) expect(response.status).toBe(400)
  expect((await photo({ photo: `data:image/jpeg;base64,${'A'.repeat(4_300_000)}` })).status).toBe(413)
  expect(calls).toBe(0)
  expect(await aiUsedThisMonth()).toBe(0)
})

it('stops one person after ten tries in a minute', async () => {
  for (let i = 0; i < 10; i++) expect((await text()).status).toBe(200)
  const response = await text()
  expect(response.status).toBe(429)
  expect((await response.json()).code).toBe('busy')
  expect(calls).toBe(10)
})

it('says what to do without a key, and asks nobody', async () => {
  vi.stubEnv('GEMINI_API_KEY', '')
  const response = await text()
  expect(response.status).toBe(503)
  expect(await response.json()).toEqual({ code: 'no-key', error: expect.stringContaining('Ask your admin') })
  person = { ...person, role: 'admin' }
  expect((await (await photo()).json()).error).toContain('GEMINI_API_KEY')
  expect((await aiStatus('admin')).problem).toContain('GEMINI_API_KEY')
  expect(calls).toBe(0)
})

it('never shows or logs the key or what Google said', async () => {
  const seen: string[] = []
  for (const status of [400, 401, 403, 429, 500]) {
    answer = { status, body: { error: { message: `raw message about ${KEY}`, details: [{ key: KEY }] } } }
    for (const response of [await text(), await photo()]) seen.push(await response.text(), JSON.stringify([...response.headers]))
  }
  seen.push(JSON.stringify([await aiStatus('admin'), await aiStatus('staff')]), JSON.stringify(log.mock.calls))
  expect(log).toHaveBeenCalledTimes(10)
  expect(seen.join()).not.toMatch(/secret-test-key|raw message|Fresh roast/)
})
