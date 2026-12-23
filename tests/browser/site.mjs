// Tests the finished site in a real browser, on Postgres and MySQL at the same time.
// Needs: pnpm db:start && pnpm build. Uses its own "toolbox_browser" databases and a pretend email service.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { chromium } from 'playwright'
import { mysqlOptions } from '../../lib/db/mysql-options.mjs'

const NAME = 'toolbox_browser'
const databases = [
  { name: 'postgres', url: `postgres://postgres:local@127.0.0.1:5544/${NAME}`, port: 3211, mail: 3221 },
  { name: 'mysql', url: `mysql://root:local@127.0.0.1:5545/${NAME}`, port: 3212, mail: 3222 },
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
  const app = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', String(port)], {
    env: { ...process.env, DATABASE_URL: url, SITE_URL: site, BETTER_AUTH_SECRET: 'browser-test-browser-test-browser-test', FIRST_ADMIN_EMAIL: 'anna@brekkacoffee.example', COMPANY_EMAIL_DOMAIN: 'brekkacoffee.example', RESEND_API_KEY: 'test', RESEND_BASE_URL: `http://localhost:${mail}`, EMAIL_FROM: 'toolbox@brekkacoffee.example', GEMINI_API_KEY: '', IMAGE_TEST: '' },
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
      const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage()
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

    for (const path of ['/', '/staff', '/settings', '/social-post', '/post-text', '/signature', '/product-photo']) {
      const res = await fetch(site + path, { redirect: 'manual' })
      assert.equal(res.status, 307, path)
      assert.equal(res.headers.get('location'), '/sign-in', path)
    }
    for (const path of ['/dev-inbox', '/image-test', '/api/image-test/headline/square', '/api/auth/get-session']) assert.equal((await fetch(site + path)).status, 404, path)
    step('strangers see only the sign-in page')

    const annaPage = await open()
    await annaPage.goto(`${site}/sign-in`)
    await annaPage.screenshot({ path: `output/browser/${name}-sign-in.png` })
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

    await annaPage.getByRole('link', { name: 'Staff', exact: true }).click()
    await annaPage.getByLabel('Invite by email').fill('erik@other.example')
    await annaPage.getByRole('button', { name: 'Send invite' }).click()
    await annaPage.getByText('Invite sent to erik@other.example.').waitFor()
    assert.match((await newEmail('erik@other.example', 1)).subject, /You can now use/)
    const erikPage = await open()
    await signIn(erikPage, 'erik@other.example')
    assert.equal(await erikPage.getByRole('link', { name: 'Staff', exact: true }).count(), 0)
    assert.equal(await erikPage.getByRole('link', { name: 'Settings' }).count(), 0)
    for (const path of ['/staff', '/settings']) assert.equal((await erikPage.goto(site + path)).status(), 404, path)
    step('invited staff sign in and are refused at Staff and Settings')

    await annaPage.getByRole('link', { name: 'Settings' }).click()
    await annaPage.getByRole('checkbox', { name: /Post text/ }).uncheck()
    await annaPage.getByText('Saved').waitFor()
    await annaPage.screenshot({ path: `output/browser/${name}-settings.png`, fullPage: true })
    assert.equal((await erikPage.goto(`${site}/post-text`)).status(), 404)
    await erikPage.goto(site)
    assert.equal(await erikPage.getByRole('link', { name: /Post text/ }).count(), 0)
    await annaPage.getByRole('checkbox', { name: /Post text/ }).check()
    await annaPage.getByText('Saved').waitFor()
    step('a tool that is turned off is gone for staff')

    await annaPage.goto(`${site}/staff`)
    await annaPage.screenshot({ path: `output/browser/${name}-staff.png`, fullPage: true })
    await annaPage.getByRole('button', { name: 'Remove erik@other.example' }).click()
    await annaPage.getByRole('button', { name: 'Yes, remove erik@other.example' }).click()
    await annaPage.getByRole('row', { name: /erik@other/ }).waitFor({ state: 'detached' })
    await erikPage.goto(site)
    await erikPage.waitForURL('**/sign-in')
    step('a removed person is out at once')

    for (const path of ['/', '/staff', '/settings']) {
      await annaPage.setViewportSize({ width: 360, height: 740 })
      await annaPage.goto(site + path)
      assert.equal(await annaPage.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${path} is too wide on a phone`)
    }
    await annaPage.getByRole('button', { name: 'Sign out' }).click()
    await annaPage.waitForURL('**/sign-in')
    assert.equal((await annaPage.goto(`${site}/staff`)).url(), `${site}/sign-in`)
    step('pages fit a phone, and signing out works')
    assert.deepEqual(problems, [])
    assert.doesNotMatch(log, /error/i)
  } catch (error) {
    if (log) console.error(`${name} site log:\n${log.slice(-3000)}`)
    throw error
  } finally {
    app.kill()
    mailServer.close()
  }
}

const browser = await chromium.launch()
const results = await Promise.allSettled(databases.map((d) => test(d, browser)))
await browser.close()
results.forEach((r, i) => console.log(databases[i].name, r.status === 'fulfilled' ? 'PASSED' : `FAILED: ${r.reason.stack}`))
process.exitCode = results.every((r) => r.status === 'fulfilled') ? 0 : 1
