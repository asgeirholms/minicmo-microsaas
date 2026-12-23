import 'server-only'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { nextCookies } from 'better-auth/next-js'
import { magicLink } from 'better-auth/plugins'
import { eq } from 'drizzle-orm'
import { accessFor } from './access'
import { getBrand } from './brand'
import { db, isMysql, t } from './db'
import { buttonEmail, sendEmail } from './email'
import { siteUrl } from './env'

export const LINK_MINUTES = 15

function create() {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret || secret.length < 32) throw new Error('BETTER_AUTH_SECRET is missing or shorter than 32 characters. Run `openssl rand -base64 32` and add the result to the settings.')
  return betterAuth({
    secret,
    baseURL: siteUrl(),
    telemetry: { enabled: false },
    database: drizzleAdapter(db(), { provider: isMysql() ? 'mysql' : 'pg', schema: t, transaction: true }),
    // Sessions are read from the database on every request, so a removed person is out at once.
    session: { expiresIn: 60 * 60 * 24 * 30, cookieCache: { enabled: false } },
    user: {
      additionalFields: {
        role: { type: 'string', input: false, defaultValue: 'staff' },
        jobTitle: { type: 'string', input: false, defaultValue: '' },
        phone: { type: 'string', input: false, defaultValue: '' },
        lastSignInAt: { type: 'date', input: false, required: false },
      },
    },
    databaseHooks: {
      user: {
        create: {
          // Checked again when the link is used: access can change after the email was sent.
          before: async (user) => {
            const access = await accessFor(user.email)
            return access ? { data: { ...user, role: access.role } } : false
          },
        },
      },
      session: {
        create: {
          after: async (session) => {
            await db().update(t.user).set({ lastSignInAt: new Date() }).where(eq(t.user.id, session.userId))
          },
        },
      },
    },
    plugins: [
      magicLink({
        expiresIn: LINK_MINUTES * 60,
        storeToken: 'hashed',
        sendMagicLink: async ({ email, token }) => {
          const brand = await getBrand()
          // The link opens a page with a button. Email scanners open links, but they do not press buttons.
          await sendEmail(
            buttonEmail(email, brand, {
              subject: `Sign in to the ${brand.name} toolbox`,
              text: `Here is your sign-in link. It works once and expires in ${LINK_MINUTES} minutes. If you did not ask for it, ignore this email.`,
              button: 'Sign in',
              url: `${siteUrl()}/sign-in/confirm?token=${encodeURIComponent(token)}`,
            }),
          )
        },
      }),
      nextCookies(), // must stay last
    ],
  })
}

let instance: ReturnType<typeof create> | undefined
/** Better Auth's own web addresses are not switched on. Pages and actions call it from the server only. */
export const auth = () => (instance ??= create())
