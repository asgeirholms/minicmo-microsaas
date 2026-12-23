import 'server-only'

/** The site's own address. Links in emails use it, never the address in the request. */
export function siteUrl() {
  const url = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
  if (url) return url.replace(/\/+$/, '')
  if (process.env.NODE_ENV === 'production') throw new Error('SITE_URL is missing. Set it to the address of this site, such as https://toolbox.example.com.')
  return 'http://localhost:3000'
}

const email = (value?: string) => value?.trim().toLowerCase() || null

export const firstAdminEmail = () => email(process.env.FIRST_ADMIN_EMAIL)

/** Such as "brekkacoffee.example". Without it, only invited people can sign in. */
export const companyDomain = () => email(process.env.COMPANY_EMAIL_DOMAIN)?.replace(/^@/, '') || null

export const hasAiKey = () => Boolean(process.env.GEMINI_API_KEY)
