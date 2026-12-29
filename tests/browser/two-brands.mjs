// Tests a site with two brands and one owner in a real browser. Needs: pnpm db:start.
// Makes a copy of this project in a temporary folder and gives it two made-up brands. This project is not changed.
import assert from 'node:assert/strict'
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import os from 'node:os'
import path from 'node:path'
import pg from 'pg'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { localDatabase } from '../../scripts/local-ports.mjs'

const here = process.cwd()
const out = path.join(here, 'output/two-brands')
mkdirSync(out, { recursive: true })
const NAME = 'toolbox_two_brands'
const [port, mail] = [3241, 3242]
const site = `http://localhost:${port}`
const OWNER = 'owner@both.example'

const folder = mkdtempSync(path.join(os.tmpdir(), 'two-brands-'))
const run = (command, ...args) => {
  const { status, stdout } = spawnSync(command, args, { cwd: folder, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', maxBuffer: 1e8 })
  if (status !== 0) throw new Error(`${args.join(' ')} failed:\n${stdout}`)
}
let app, mailServer, browser
let log = ''
let aiWait = 0
try {
  const skip = new Set(['node_modules', '.next', '.git', '.vercel', 'output', 'brands', 'docs'])
  for (const name of readdirSync(here)) if (!skip.has(name) && !name.startsWith('.env')) cpSync(path.join(here, name), path.join(folder, name), { recursive: true })
  try {
    execFileSync('cp', ['-al', path.join(here, 'node_modules'), folder], { stdio: 'ignore' }) // links, so it takes no room
  } catch {
    cpSync(path.join(here, 'node_modules'), path.join(folder, 'node_modules'), { recursive: true, verbatimSymlinks: true })
  }
  // The second brand has other colours, another logo, and a font with other letter widths: the first brand's font in bold only.
  const first = readdirSync('brands', { withFileTypes: true }).find((f) => f.isDirectory()).name
  const { logoUrl: _, ...real } = JSON.parse(readFileSync(`brands/${first}/brand.json`, 'utf8'))
  const brands = {
    flour: { name: 'Flour Mill', logoHasName: false, fontFiles: real.fontFiles, font: 'Flour Sans', colors: { primary: '#0E4A4F', accent: '#FF7A59', soft: '#F6C9A8', ink: '#14201F', paper: '#FFFFFF' } },
    stone: { name: 'Stone Works', logoHasName: false, fontFiles: { 700: Object.values(real.fontFiles).at(-1) }, font: 'Stone Sans', colors: { primary: '#5B1E3F', accent: '#E8C547', soft: '#D9D3E8', ink: '#1B1019', paper: '#FFFFFF' }, logoUrl: 'https://stone.example/logo.png' },
  }
  for (const [id, change] of Object.entries(brands)) {
    cpSync(`brands/${first}`, path.join(folder, 'brands', id), { recursive: true })
    writeFileSync(path.join(folder, 'brands', id, 'logo.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30"><path fill="${change.colors.primary}" d="${id === 'flour' ? 'M15 0a15 15 0 1 0 .1 0Z' : 'M0 0h30v30H0Z'}"/></svg>`)
    writeFileSync(path.join(folder, 'brands', id, 'brand.json'), JSON.stringify({ ...real, logo: 'logo.svg', ...change, website: `${id}.example`, voice: { ...real.voice, about: `About ${id}.` } }))
  }
  // One design only the second brand may use. The real brands are not here, so designs may not name them.
  for (const file of readdirSync(path.join(folder, 'designs'), { recursive: true }).filter((f) => f.endsWith('index.tsx') || f.endsWith('.ts'))) {
    const at = path.join(folder, 'designs', file)
    writeFileSync(at, readFileSync(at, 'utf8').replace(/\n *brands: \[[^\]]*\],.*/g, ''))
  }
  const stamp = path.join(folder, 'designs/posts/stamp/index.tsx')
  const code = readFileSync(stamp, 'utf8')
  assert(code.includes("  name: 'Photo with stamp',"))
  writeFileSync(stamp, code.replace("  name: 'Photo with stamp',", "  name: 'Photo with stamp',\n  brands: ['stone'],"))
  run('node', 'scripts/lists.mjs')
  run('node', 'scripts/brand.mjs')
  run('node', 'node_modules/next/dist/bin/next', 'build')
  console.log('a site with two brands builds')

  const c = new pg.Client({ connectionString: localDatabase.postgres('postgres') })
  await c.connect()
  await c.query(`drop database if exists ${NAME} with (force)`)
  await c.query(`create database ${NAME}`)
  await c.end()
  const env = { ...process.env, DATABASE_URL: localDatabase.postgres(NAME), SITE_URL: site, BETTER_AUTH_SECRET: 'browser-test-browser-test-browser-test', FIRST_ADMIN_EMAIL: OWNER, COMPANY_EMAIL_DOMAIN: '', RESEND_API_KEY: 'test', RESEND_BASE_URL: `http://localhost:${mail}`, EMAIL_FROM: 'toolbox@both.example', GEMINI_API_KEY: 'browser-test-secret-key', GEMINI_BASE_URL: `http://localhost:${mail}`, IMAGE_TEST: '' }
  execFileSync('node', ['scripts/migrate.mjs'], { cwd: folder, env })

  // Pretends to be both the email service and Google Gemini. The AI answers with the brand it was asked to write for.
  const sent = []
  mailServer = createServer(async (req, res) => {
    let body = ''
    for await (const part of req) body += part
    const data = JSON.parse(body)
    res.setHeader('Content-Type', 'application/json')
    if (req.url === '/emails') return sent.push(data), res.end('{}')
    const name = Object.values(brands).find((b) => body.includes(`posts for ${b.name}.`))?.name
    await new Promise((r) => setTimeout(r, aiWait))
    const wanted = data.generationConfig.responseJsonSchema.required
    res.end(JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(Object.fromEntries(wanted.map((place) => [place, `${name} says hello`]))) }] }, finishReason: 'STOP' }] }))
  }).listen(mail)
  app = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', String(port)], { cwd: folder, env })
  app.stdout.on('data', (d) => (log += d))
  app.stderr.on('data', (d) => (log += d))
  for (let i = 0; !(await fetch(site).then(() => true, () => false)); i++) {
    assert(i < 80, `the site did not start:\n${log}`)
    await new Promise((r) => setTimeout(r, 250))
  }

  browser = await chromium.launch()
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] })).newPage()
  page.setDefaultTimeout(10_000)
  const problems = []
  page.on('pageerror', (e) => problems.push(e.message))
  const shot = (name) => page.screenshot({ path: `${out}/${name}.png`, fullPage: true })
  const names = /Flour Mill|Stone Works/

  await page.goto(`${site}/sign-in`)
  assert.doesNotMatch(await page.content(), names)
  const styles = await page.evaluate(async () => (await Promise.all([...document.querySelectorAll('link[rel=stylesheet]')].map(async (link) => (await fetch(link.href)).text()))).join())
  assert(styles.length > 1000)
  assert.doesNotMatch(styles, /Flour Sans|Stone Sans/)
  await shot('sign-in')
  await page.getByLabel('Work email').fill(OWNER)
  await page.getByRole('button', { name: 'Email me a sign-in link' }).click()
  await page.getByRole('heading', { name: 'Check your email' }).waitFor()
  for (let i = 0; i < 50 && !sent.length; i++) await new Promise((r) => setTimeout(r, 100))
  assert.doesNotMatch(JSON.stringify(sent[0]), names)
  assert.equal(sent[0].subject, 'Sign in to the toolbox')
  console.log('the sign-in page and email name neither brand')

  await page.goto(sent[0].text.match(/http:\S+/)[0])
  assert.doesNotMatch(await page.content(), names)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.waitForURL(`${site}/flour`)
  const switchTo = async (name, address) => {
    await page.getByRole('navigation', { name: 'Brand' }).getByRole('link', { name }).click()
    await page.waitForURL(site + address)
  }
  const look = () => page.evaluate(() => {
    const frame = getComputedStyle(document.querySelector('main').parentElement)
    return { font: frame.fontFamily, primary: frame.getPropertyValue('--brand-primary'), title: document.title }
  })
  const flour = await look()
  assert.match(flour.font, /Flour Sans/)
  await shot('home-flour')
  await switchTo('Stone Works', '/stone')
  await page.getByText('Everything here already uses the Stone Works').waitFor()
  await page.waitForFunction(() => document.title === 'Stone Works toolbox')
  const stone = await look()
  assert.match(stone.font, /Stone Sans/)
  assert.equal(stone.primary, '#5B1E3F')
  await page.waitForLoadState('networkidle')
  await shot('home-stone')
  await page.goto(site)
  await page.waitForURL(`${site}/stone`)
  await page.getByRole('link', { name: 'Staff', exact: true }).click()
  await page.getByRole('heading', { name: 'Staff', exact: true }).waitFor()
  assert.equal((await look()).primary, stone.primary)
  console.log('the switch changes the whole look, and the site remembers the last brand')

  // Write once, then use it for both brands.
  await page.goto(`${site}/flour/social-post`)
  assert.equal(await page.getByRole('button', { name: 'Photo with stamp' }).count(), 0)
  await page.locator('input[type=file]').setInputFiles('public/sample/photo.jpg')
  await page.getByText('Move the photo').waitFor()
  await page.getByRole('textbox', { name: 'Headline' }).fill('Written once for two brands')
  await page.getByRole('textbox', { name: 'Smaller text' }).fill('Saturday from 13:00 to 15:00')
  await page.getByRole('button', { name: 'Portrait', exact: true }).click()
  const pictures = {}
  const download = async (id) => {
    const waiting = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Download PNG' }).click()
    const file = await waiting
    assert.equal(file.suggestedFilename(), `${brands[id].name.toLowerCase().replace(' ', '-')}-headline-portrait.png`)
    await file.saveAs(`${out}/post-${id}.png`)
    const { data } = await sharp(`${out}/post-${id}.png`).extract({ left: 4, top: 1340, width: 1, height: 1 }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
    pictures[id] = `#${data.toString('hex')}`.toUpperCase()
    assert.equal(pictures[id], brands[id].colors.primary, `the ${id} picture has the ${id} colour`)
  }
  await download('flour')
  await switchTo('Stone Works', '/stone/social-post')
  await page.getByRole('button', { name: 'Photo with stamp' }).waitFor()
  assert.equal(await page.getByRole('textbox', { name: 'Headline' }).inputValue(), 'Written once for two brands')
  await download('stone')
  await shot('social-post-stone')
  // A design of one brand is left alone when switching to the other.
  await page.getByRole('button', { name: 'Photo with stamp' }).click()
  await page.getByRole('textbox', { name: 'Stamp text' }).waitFor()
  await switchTo('Flour Mill', '/flour/social-post')
  await page.getByRole('textbox', { name: 'Headline' }).waitFor()
  const refused = await page.evaluate(async () => {
    const send = async (brand, design) => (await fetch('/api/posts', { method: 'POST', body: JSON.stringify({ brand, design, size: 'square', values: {}, places: {} }) })).json()
    return [await send('flour', 'stamp'), await send('nope', 'headline')]
  })
  assert.match(refused[0].error, /does not exist/)
  assert.match(refused[1].error, /cannot use this brand/)
  console.log('a post is written once and downloaded for both brands, each in its own look')

  const write = async (id) => {
    await page.getByRole('button', { name: 'Write the text' }).click()
    await page.getByRole('textbox', { name: 'Facebook text' }).waitFor()
    assert.equal(await page.getByRole('textbox', { name: 'Facebook text' }).inputValue(), `${brands[id].name} says hello`)
  }
  await page.getByRole('link', { name: 'Post text' }).click()
  await page.getByLabel('What is the news?').fill('We open on Saturday')
  await write('flour')
  await switchTo('Stone Works', '/stone/post-text')
  assert.equal(await page.getByLabel('What is the news?').inputValue(), 'We open on Saturday')
  assert.equal(await page.getByRole('textbox', { name: 'Facebook text' }).count(), 0)
  await write('stone')
  await switchTo('Flour Mill', '/flour/post-text')
  assert.equal(await page.getByRole('textbox', { name: 'Facebook text' }).inputValue(), 'Flour Mill says hello')
  // An answer that arrives after switching away and back is shown.
  aiWait = 2500
  await page.getByRole('textbox', { name: 'Facebook text' }).fill('Old')
  await page.getByRole('button', { name: 'Write the text' }).click()
  await switchTo('Stone Works', '/stone/post-text')
  await page.getByRole('button', { name: 'Write the text' }).waitFor()
  await switchTo('Flour Mill', '/flour/post-text')
  await page.getByRole('button', { name: 'Writing' }).waitFor()
  await page.waitForFunction(() => document.querySelector('[aria-label="Facebook text"]').value === 'Flour Mill says hello')
  await page.getByRole('button', { name: 'Write the text' }).waitFor()
  aiWait = 0
  console.log('the AI writes in the voice of the brand that is open')

  await page.getByRole('link', { name: 'Product photos' }).click()
  await page.locator('input[type=file]').setInputFiles('public/sample/photo.jpg')
  await page.getByRole('radio').nth(1).check()
  await page.getByLabel('Mood').selectOption({ index: 1 })
  await switchTo('Stone Works', '/stone/product-photo')
  await page.getByText('photo.jpg').waitFor()
  assert(await page.getByRole('radio').nth(1).isChecked())
  assert.equal(await page.getByLabel('Mood').evaluate((list) => list.selectedIndex), 1)
  await shot('product-photo-stone')
  await switchTo('Flour Mill', '/flour/product-photo')

  await page.getByRole('link', { name: 'Signature' }).click()
  await page.getByLabel('Name', { exact: true }).fill('Lára Berg')
  await page.getByLabel('Email', { exact: true }).fill('hello@flour.example')
  await page.getByLabel('Job title').fill('Miller')
  await switchTo('Stone Works', '/stone/signature')
  await page.waitForFunction(() => document.querySelector('input[name=jobTitle]')?.value === '')
  await switchTo('Flour Mill', '/flour/signature') // not saved yet, and still there
  await page.waitForFunction(() => document.querySelector('input[name=jobTitle]')?.value === 'Miller')
  await page.getByRole('button', { name: 'Save my details' }).click()
  await page.getByText('Saved').waitFor()
  await switchTo('Stone Works', '/stone/signature')
  await page.waitForFunction(() => document.querySelector('input[name=name]')?.value === 'Lára Berg')
  assert.equal(await page.getByLabel('Email', { exact: true }).inputValue(), OWNER)
  await page.getByLabel('Email', { exact: true }).fill('not an email')
  await page.getByRole('button', { name: 'Save my details' }).click()
  await page.getByText('Enter an email address').waitFor()
  await page.getByLabel('Email', { exact: true }).fill('post@stone.example')
  await page.getByLabel('Job title').fill('Stonemason')
  await page.getByRole('button', { name: 'Save my details' }).click()
  await page.getByText('Saved').waitFor()
  const signature = async () => {
    await page.getByRole('button', { name: 'Copy signature' }).click()
    await page.getByText('Copied. Now paste it').waitFor()
    return page.evaluate(async () => (await (await navigator.clipboard.read())[0].getType('text/html')).text())
  }
  await page.reload()
  const stoneSignature = await signature()
  for (const text of ['Stonemason', 'post@stone.example', 'https://stone.example/logo.png']) assert(stoneSignature.includes(text), text)
  assert.doesNotMatch(stoneSignature, /flour|localhost/i)
  await shot('signature-stone')
  await page.goto(`${site}/flour/signature`)
  const flourSignature = await signature()
  for (const text of ['Miller', 'hello@flour.example', `${site}/brand-logo/flour.png`]) assert(flourSignature.includes(text), text)
  assert.doesNotMatch(flourSignature, /stone/i)
  console.log('each brand has its own signature, and neither mentions the other')

  await page.goto(`${site}/settings`)
  for (const { name } of Object.values(brands)) await page.getByRole('heading', { name }).waitFor()
  await shot('settings')
  await page.setViewportSize({ width: 360, height: 740 })
  for (const address of ['/flour', '/stone', '/stone/social-post', '/stone/signature', '/settings', '/staff']) {
    await page.goto(site + address)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${address} is too wide on a phone`)
    if (address !== '/settings') await shot(`phone${address.replaceAll('/', '-')}`)
  }
  assert.deepEqual(problems, [])
  assert.doesNotMatch(log, /(?<!-)\berror\b/i)
  console.log('PASSED. The pictures are in output/two-brands.')
} catch (error) {
  if (log) console.error(`site log:\n${log.slice(-3000)}`)
  throw error
} finally {
  await browser?.close()
  app?.kill()
  mailServer?.close()
  rmSync(folder, { recursive: true, force: true })
}
