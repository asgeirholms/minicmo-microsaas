import { globSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

// Anyone can open these. Everything else has to check who is asking.
const open = ['app/sign-in/page.tsx', 'app/sign-in/actions.ts', 'app/sign-in/confirm/page.tsx', 'app/brand-logo/[file]/route.ts', 'app/dev-inbox/page.tsx', 'app/image-test/page.tsx', 'app/api/image-test/[design]/[size]/route.ts']
const files = globSync('app/**/{page.tsx,route.ts,route.tsx,actions.ts}').map((f) => f.replaceAll('\\', '/'))

it('finds the pages', () => expect(files.length).toBeGreaterThan(8))

for (const file of files.filter((f) => !open.includes(f)))
  it(`${file} checks sign-in in every page, route and action`, () => {
    const code = readFileSync(file, 'utf8')
    const parts = code.split(/export (?:default )?(?:async )?(?:function|const) /).slice(1).filter((p) => !/^(metadata|dynamic|maxDuration|runtime|generateMetadata)\b/.test(p))
    expect(parts.length).toBeGreaterThan(0)
    for (const part of parts) if (part.includes('requireToolApi(')) expect(part).toContain('if (refused) return refused')
    for (const part of parts) expect(part, part.split('\n')[0]).toMatch(/await require(Person|Admin|Brand|Tool|ToolApi)\(/)
  })

it('keeps the pages for testing switched off on a live site', () => {
  expect(readFileSync('app/dev-inbox/page.tsx', 'utf8')).toContain('if (!usesDevInbox()) notFound()')
  for (const file of open.filter((f) => f.includes('image-test'))) expect(readFileSync(file, 'utf8')).toContain("process.env.IMAGE_TEST !== 'on'")
})

it('asks who is asking before it uses a brand', () => {
  // getBrand checks nothing. These may use it: open pages, and Settings, where an admin sees every brand.
  const allowed = [...open, 'app/(site)/(admin)/settings/page.tsx']
  expect(files.filter((f) => !allowed.includes(f) && /\bgetBrand\b/.test(readFileSync(f, 'utf8')))).toEqual([])
})
