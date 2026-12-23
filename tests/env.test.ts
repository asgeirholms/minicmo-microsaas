import { afterEach, expect, it, vi } from 'vitest'
import { clientAddress } from '@/lib/env'

afterEach(() => vi.unstubAllEnvs())
const ask = (headers: Record<string, string>) => clientAddress(new Headers(headers))

it('does not believe an address that the visitor wrote', () => {
  vi.stubEnv('VERCEL', '')
  for (const name of ['', 'x-forwarded-for']) {
    vi.stubEnv('CLIENT_IP_HEADER', name)
    expect(ask({ 'x-forwarded-for': '1.1.1.1, 9.9.9.9', 'x-real-ip': '2.2.2.2' })).toBe('9.9.9.9')
  }
})

it('uses the header of the host', () => {
  vi.stubEnv('CLIENT_IP_HEADER', '')
  vi.stubEnv('VERCEL', '1')
  expect(ask({ 'x-real-ip': '9.9.9.9', 'x-forwarded-for': '1.1.1.1' })).toBe('9.9.9.9')
  vi.stubEnv('CLIENT_IP_HEADER', 'cf-connecting-ip')
  expect(ask({ 'cf-connecting-ip': '8.8.8.8', 'x-real-ip': '9.9.9.9' })).toBe('8.8.8.8')
})
