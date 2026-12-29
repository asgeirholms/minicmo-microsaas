// Tests the finished site in a real browser, on Postgres and MySQL at the same time.
// Needs: pnpm db:start && pnpm build. Uses its own "toolbox_browser" databases and pretend email and AI services.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { fileName } from '../../app/(site)/[brand]/social-post/file-name.ts'
import { mysqlOptions } from '../../lib/db/mysql-options.mjs'
import { localDatabase } from '../../scripts/local-ports.mjs'

// The tests must also pass after you change the brands. With more than one, this tests the first.
const brandId = readdirSync('brands', { withFileTypes: true }).filter((f) => f.isDirectory()).map((f) => f.name).sort()[0]
const brand = JSON.parse(readFileSync(`brands/${brandId}/brand.json`, 'utf8'))
const NAME = 'toolbox_browser'
const databases = [
  { name: 'postgres', url: localDatabase.postgres(NAME), port: 3211, mail: 3221 },
  { name: 'mysql', url: localDatabase.mysql(NAME), port: 3212, mail: 3222 },
]
mkdirSync('output/browser', { recursive: true })

async function freshDatabase(url) {
  const server = new URL(url)
  if (url.startsWith('mysql')) {
    server.pathname = '/'
    const { createConnection } = await import('mysql2/promise')
    const c = await createConnection(mysqlOptions(server.href))
    await c.query(`drop database if exists ${NAME}`)
    await c.query(`create database ${NAME}`)
    await c.end()
  } else {
    server.pathname = '/postgres'
    const { default: pg } = await import('pg')
    const c = new pg.Client({ connectionString: server.href })
    await c.connect()
    await c.query(`drop database if exists ${NAME} with (force)`)
    await c.query(`create database ${NAME}`)
    await c.end()
  }
  execFileSync('node', ['scripts/migrate.mjs'], { env: { ...process.env, DATABASE_URL: url } })
}

async function test({ name, url, port, mail }, browser) {
  const site = `http://localhost:${port}`
  const step = (text) => console.log(`${name}: ${text}`)
  await freshDatabase(url)

  const sent = []
  const mailServer = createServer(async (req, res) => {
    let body = ''
    for await (const part of req) body += part
    sent.push(JSON.parse(body))
    res.end('{}')
  }).listen(mail)
  // A pretend Google Gemini: gives back texts, or the product photo as the "new" picture.
  let aiCalls = 0
  const aiServer = createServer(async (req, res) => {
    let body = ''
    for await (const part of req) body += part
    const { contents, generationConfig } = JSON.parse(body)
    aiCalls++
    const wanted = generationConfig.responseJsonSchema?.required
    const photo = contents[0].parts.find((part) => part.inlineData)
    const parts = wanted ? [{ text: JSON.stringify(Object.fromEntries(wanted.map((place) => [place, `Text for ${place}`]))) }] : [photo]
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ candidates: [{ content: { role: 'model', parts }, finishReason: 'STOP' }] }))
  }).listen(mail + 10)
  const app = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', String(port)], {
    env: { ...process.env, DATABASE_URL: url, SITE_URL: site, BETTER_AUTH_SECRET: 'browser-test-browser-test-browser-test', FIRST_ADMIN_EMAIL: 'anna@brekkacoffee.example', COMPANY_EMAIL_DOMAIN: 'brekkacoffee.example', RESEND_API_KEY: 'test', RESEND_BASE_URL: `http://localhost:${mail}`, EMAIL_FROM: 'toolbox@brekkacoffee.example', GEMINI_API_KEY: 'browser-test-secret-key', GEMINI_BASE_URL: `http://localhost:${mail + 10}`, IMAGE_TEST: '' },
  })
  let log = ''
  app.stdout.on('data', (d) => (log += d))
  app.stderr.on('data', (d) => (log += d))
  try {
    for (let i = 0; ; i++) {
      if (await fetch(site).then(() => true, () => false)) break
      assert(i < 60, `the site did not start:\n${log}`)
      await new Promise((r) => setTimeout(r, 250))
    }
    const problems = []
    const open = async () => {
      const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] })).newPage()
      page.setDefaultTimeout(10_000)
      page.on('pageerror', (e) => problems.push(e.message))
      return page
    }
    const newEmail = async (to, count) => {
      for (let i = 0; i < 40; i++) {
        const mine = sent.filter((m) => m.to === to)
        if (mine.length >= count) return mine[count - 1]
        await new Promise((r) => setTimeout(r, 100))
      }
      return null
    }
    const ask = async (page, email) => {
      await page.goto(`${site}/sign-in`)
      await page.getByLabel('Work email').fill(email)
      await page.getByRole('button', { name: 'Email me a sign-in link' }).click()
      await page.getByRole('heading', { name: 'Check your email' }).waitFor()
    }
    const signIn = async (page, email) => {
      const had = sent.filter((m) => m.to === email).length
      await ask(page, email)
      const link = (await newEmail(email, had + 1)).text.match(/http:\S+/)[0]
      await fetch(link) // an email scanner opens the link first
      await page.goto(link)
      await page.getByRole('button', { name: 'Sign in' }).click()
      await page.getByRole('heading', { name: 'What do you want to make?' }).waitFor()
      return link
    }

    for (const path of ['/', '/staff', '/settings', ...['', '/social-post', '/post-text', '/signature', '/product-photo'].map((path) => `/${brandId}${path}`)]) {
      const res = await fetch(site + path, { redirect: 'manual' })
      assert.equal(res.status, 307, path)
      assert.equal(res.headers.get('location'), '/sign-in', path)
    }
    for (const path of ['/brand-logo/nope.png', '/dev-inbox', '/image-test', '/api/image-test/headline/square', '/api/auth/get-session']) assert.equal((await fetch(site + path)).status, 404, path)
    for (const path of ['/api/posts', '/api/post-text', '/api/product-photo']) assert.equal((await fetch(site + path, { method: 'POST', body: '{}' })).status, 401, path)
    const logo = await fetch(`${site}/brand-logo/${brandId}.png`)
    assert.equal(logo.headers.get('content-type'), 'image/png')
    step('strangers see only the sign-in page and the logo')

    const annaPage = await open()
    await annaPage.goto(`${site}/sign-in`)
    await annaPage.screenshot({ path: `output/browser/${name}-sign-in.png` })
    assert.doesNotMatch(await annaPage.content(), /\/sample\//)
    await ask(annaPage, 'stranger@other.example')
    assert.equal(await newEmail('stranger@other.example', 1), null)
    step('a stranger gets the same answer and no email')

    const link = await signIn(annaPage, 'anna@brekkacoffee.example')
    await annaPage.waitForLoadState('networkidle')
    await annaPage.screenshot({ path: `output/browser/${name}-home.png`, fullPage: true })
    const other = await open()
    await other.goto(link)
    await other.getByRole('button', { name: 'Sign in' }).click()
    await other.getByRole('heading', { name: 'This link no longer works' }).waitFor()
    step('the admin signs in, and the used link is refused')

    // Before the page's scripts are ready, or without them, the sign-in forms still work.
    const plain = await (await browser.newContext({ javaScriptEnabled: false })).newPage()
    await plain.goto(`${site}/sign-in`)
    await plain.getByLabel('Work email').fill('anna@brekkacoffee.example')
    await plain.getByRole('button', { name: 'Email me a sign-in link' }).click()
    await plain.getByRole('heading', { name: 'Check your email' }).waitFor()
    await plain.goto((await newEmail('anna@brekkacoffee.example', 2)).text.match(/http:\S+/)[0])
    await plain.getByRole('button', { name: 'Sign in' }).click()
    await plain.getByRole('heading', { name: 'What do you want to make?' }).waitFor()
    step('signing in works without scripts')

    await annaPage.getByRole('link', { name: 'Staff', exact: true }).click()
    await annaPage.getByLabel('Role').selectOption('admin')
    await annaPage.getByLabel('Invite by email').fill('not-an-email')
    await annaPage.getByRole('button', { name: 'Send invite' }).click()
    await annaPage.getByText('Enter an email address').waitFor()
    assert.equal(await annaPage.getByLabel('Role').inputValue(), 'admin', 'the role stays after a mistake')
    await annaPage.getByLabel('Role').selectOption('staff')
    await annaPage.getByLabel('Invite by email').fill('erik@other.example')
    await annaPage.getByRole('button', { name: 'Send invite' }).click()
    await annaPage.getByText('Invite sent to erik@other.example.').waitFor()
    assert.match((await newEmail('erik@other.example', 1)).subject, /You can now use/)
    const erikPage = await open()
    await signIn(erikPage, 'erik@other.example')
    assert.equal(await erikPage.getByRole('link', { name: 'Staff', exact: true }).count(), 0)
    assert.equal(await erikPage.getByRole('link', { name: 'Settings' }).count(), 0)
    for (const path of ['/staff', '/settings', '/nope', `/${brandId}/nope`]) assert.equal((await erikPage.goto(site + path)).status(), 404, path)
    step('invited staff sign in and are refused at Staff and Settings')

    // Staff use every tool.
    await erikPage.goto(`${site}/${brandId}/social-post`)
    await erikPage.getByRole('button', { name: 'Download PNG' }).click()
    await erikPage.getByText('Not ready yet: "Photo", "Headline", "Smaller text".').waitFor()
    await erikPage.locator('input[type=file]').setInputFiles('public/sample/photo.jpg')
    await erikPage.getByText('Move the photo').waitFor()
    await erikPage.getByRole('textbox', { name: 'Headline' }).fill('Þorláksmessukaffi á föstudaginn')
    await erikPage.getByRole('button', { name: 'Download PNG' }).click()
    await erikPage.getByText('Not ready yet: "Smaller text".').waitFor()
    assert.equal(await erikPage.evaluate(() => document.activeElement.id), 'field-small')
    const small = erikPage.getByRole('textbox', { name: 'Smaller text' })
    const example = await small.inputValue()
    await small.fill('') // an empty text is fine, and so is the same text when somebody types it
    await erikPage.getByText('Not ready yet').waitFor({ state: 'detached' })
    await small.fill(example)
    for (const [size, width, height] of [['Square', 1080, 1080], ['Portrait', 1080, 1350], ['Story', 1080, 1920], ['Wide', 1200, 630]]) {
      await erikPage.getByRole('button', { name: size, exact: true }).click()
      const waiting = erikPage.waitForEvent('download')
      await erikPage.getByRole('button', { name: 'Download PNG' }).click()
      const file = await waiting
      assert.equal(file.suggestedFilename(), fileName(brand.name, 'headline', size.toLowerCase()))
      const to = `output/browser/${name}-post-${size.toLowerCase()}.png`
      await file.saveAs(to)
      const meta = await sharp(to).metadata()
      assert.deepEqual([meta.format, meta.width, meta.height], ['png', width, height])
    }
    await erikPage.screenshot({ path: `output/browser/${name}-social-post.png`, fullPage: true })
    await erikPage.getByRole('button', { name: 'Weekly offer' }).click()
    await erikPage.getByRole('textbox', { name: 'Product' }).fill('Soap')
    let asked = 0
    erikPage.on('request', (request) => (asked += request.url().endsWith('/api/posts') ? 1 : 0))
    await erikPage.getByRole('button', { name: 'Download PNG' }).click()
    await erikPage.getByText('Not ready yet: "Price", "Valid until".').waitFor()
    assert.equal(asked, 0)
    await erikPage.screenshot({ path: `output/browser/${name}-not-ready.png`, fullPage: true })
    await erikPage.setViewportSize({ width: 390, height: 844 })
    await erikPage.screenshot({ path: `output/browser/${name}-not-ready-phone.png`, fullPage: true })
    await erikPage.setViewportSize({ width: 1280, height: 900 })
    step('a post downloads in all four sizes, but never with an example in it')

    await erikPage.goto(`${site}/${brandId}/signature`)
    await erikPage.getByLabel('Name', { exact: true }).fill('Erik <b>Lund</b>')
    await erikPage.getByLabel('Job title').fill('Head roaster')
    await erikPage.getByRole('button', { name: 'Save my details' }).click()
    await erikPage.getByText('Saved').waitFor()
    await erikPage.reload()
    assert.equal(await erikPage.getByLabel('Job title').inputValue(), 'Head roaster')
    await erikPage.getByRole('button', { name: 'Copy signature' }).click()
    await erikPage.getByText('Copied. Now paste it').waitFor()
    const copied = await erikPage.evaluate(async () => (await (await navigator.clipboard.read())[0].getType('text/html')).text())
    assert.match(copied, /Head roaster/)
    assert.doesNotMatch(copied, /<b>Lund/)
    await erikPage.screenshot({ path: `output/browser/${name}-signature.png`, fullPage: true })
    step('the signature is saved and copied, and typed code stays text')

    await annaPage.goto(`${site}/settings`)
    await annaPage.getByLabel(/Most AI results/).fill('2')
    await annaPage.getByRole('button', { name: 'Save' }).click()
    await annaPage.getByText('0 of 2 used this month').waitFor()
    await erikPage.goto(`${site}/${brandId}/post-text`)
    await erikPage.getByLabel('What is the news?').fill('Fresh roast on Saturday')
    await erikPage.getByRole('button', { name: 'Write the text' }).click()
    await erikPage.getByRole('textbox', { name: 'Facebook text' }).waitFor()
    assert.equal(await erikPage.getByRole('textbox', { name: 'Facebook text' }).inputValue(), 'Text for Facebook')
    await erikPage.screenshot({ path: `output/browser/${name}-post-text.png`, fullPage: true })
    await erikPage.goto(`${site}/${brandId}/product-photo`)
    await erikPage.getByLabel('Photo of your product').setInputFiles('public/sample/photo.jpg')
    await erikPage.getByRole('button', { name: 'Create the photo' }).click()
    await erikPage.getByText('Your photo is ready.').waitFor()
    await erikPage.screenshot({ path: `output/browser/${name}-product-photo.png`, fullPage: true })
    await erikPage.reload()
    await erikPage.getByText('The AI limit for this month is reached.').waitFor()
    const over = await erikPage.evaluate(async (brand) => (await fetch('/api/post-text', { method: 'POST', body: JSON.stringify({ brand, news: 'More', places: ['Facebook'] }) })).json(), brandId)
    assert.equal(over.code, 'limit')
    assert.equal(aiCalls, 2)
    // Signed out halfway: the work stays on the page.
    await annaPage.getByLabel(/Most AI results/).fill('50')
    await annaPage.getByRole('button', { name: 'Save' }).click()
    await annaPage.getByText('2 of 50 used').waitFor()
    const maja = await open()
    await signIn(maja, 'anna@brekkacoffee.example')
    await maja.goto(`${site}/${brandId}/post-text`)
    await maja.getByLabel('What is the news?').fill('Keep me')
    await maja.context().clearCookies()
    await maja.getByRole('button', { name: 'Write the text' }).click()
    await maja.getByText('You are signed out.').waitFor()
    assert.equal(await maja.getByLabel('What is the news?').inputValue(), 'Keep me')
    step('AI tools work, and the monthly limit stops the third call')

    await annaPage.reload() // clears the "Saved" of the limit, so the next one belongs to the tool
    await annaPage.getByRole('checkbox', { name: /Post text/ }).uncheck()
    await annaPage.getByText('Saved').waitFor()
    await annaPage.screenshot({ path: `output/browser/${name}-settings.png`, fullPage: true })
    assert.equal((await erikPage.goto(`${site}/${brandId}/post-text`)).status(), 404)
    await erikPage.goto(site)
    assert.equal(await erikPage.getByRole('link', { name: /Post text/ }).count(), 0)
    await annaPage.getByRole('checkbox', { name: /Post text/ }).check()
    await annaPage.getByText('Saved').waitFor()
    step('a tool that is turned off is gone for staff')

    await annaPage.goto(`${site}/staff`)
    await annaPage.screenshot({ path: `output/browser/${name}-staff.png`, fullPage: true })
    await annaPage.getByRole('button', { name: 'Remove Erik <b>Lund</b>' }).click()
    await annaPage.getByRole('button', { name: 'Yes, remove Erik <b>Lund</b>' }).click()
    await annaPage.getByText('was removed.').waitFor()
    await annaPage.getByRole('row', { name: /erik@other/ }).waitFor({ state: 'detached' }) // the list follows a moment later
    await erikPage.goto(site)
    await erikPage.waitForURL('**/sign-in')
    step('a removed person is out at once')

    for (const path of ['/', '/staff', '/settings', ...['', '/social-post', '/post-text', '/signature', '/product-photo'].map((path) => `/${brandId}${path}`)]) {
      await annaPage.setViewportSize({ width: 360, height: 740 })
      await annaPage.goto(site + path)
      assert.equal(await annaPage.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${path} is too wide on a phone`)
    }
    await annaPage.getByRole('button', { name: 'Sign out' }).click()
    await annaPage.waitForURL('**/sign-in')
    assert.equal((await annaPage.goto(`${site}/staff`)).url(), `${site}/sign-in`)
    step('pages fit a phone, and signing out works')
    for (const file of execFileSync('find', ['.next/static', '-type', 'f'], { encoding: 'utf8' }).trim().split('\n')) assert.doesNotMatch(readFileSync(file, 'latin1'), /GEMINI_API_KEY|RESEND_API_KEY|BETTER_AUTH_SECRET/, file)
    assert.deepEqual(problems, [])
    assert.doesNotMatch(log, /(?<!-)\berror\b/i)
  } catch (error) {
    if (log) console.error(`${name} site log:\n${log.slice(-3000)}`)
    throw error
  } finally {
    app.kill()
    mailServer.close()
    aiServer.close()
  }
}

// A browser of its own for each database: pages in one browser share a clipboard.
const results = await Promise.allSettled(databases.map(async (d) => {
  const browser = await chromium.launch()
  try {
    await test(d, browser)
  } finally {
    await browser.close()
  }
}))
results.forEach((r, i) => console.log(databases[i].name, r.status === 'fulfilled' ? 'PASSED' : `FAILED: ${r.reason.stack}`))
process.exitCode = results.every((r) => r.status === 'fulfilled') ? 0 : 1
