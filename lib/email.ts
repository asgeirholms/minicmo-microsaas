import 'server-only'

export type Email = { to: string; subject: string; text: string; html: string }
const inbox = globalThis as unknown as { toolboxInbox?: (Email & { at: Date })[] }

/** `pnpm dev` without an email key keeps emails on this computer, at /dev-inbox. A live site never does. */
export const usesDevInbox = () => process.env.NODE_ENV !== 'production' && !process.env.RESEND_API_KEY
export const devInbox = () => inbox.toolboxInbox ?? []

/** The only place that sends email. To use another service, change this function. */
export async function sendEmail(email: Email) {
  if (usesDevInbox()) {
    inbox.toolboxInbox = [{ ...email, at: new Date() }, ...devInbox()].slice(0, 20)
    return
  }
  const { RESEND_API_KEY, EMAIL_FROM } = process.env
  if (!RESEND_API_KEY || !EMAIL_FROM) throw new Error('Email is not set up. Add RESEND_API_KEY and EMAIL_FROM to the settings.')
  const res = await fetch(`${process.env.RESEND_BASE_URL ?? 'https://api.resend.com'}/emails`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: EMAIL_FROM, ...email }),
    signal: AbortSignal.timeout(15_000),
  })
  if (!res.ok) throw new Error(`The email service answered ${res.status}: ${(await res.text()).slice(0, 300)}`)
}

const escape = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** One short email with one button. */
export function buttonEmail(to: string, brand: { name: string; colors: { primary: string } }, content: { subject: string; text: string; button: string; url: string }): Email {
  const { subject, text, button, url } = content
  return {
    to,
    subject,
    text: `${text}\n\n${button}: ${url}\n\n${brand.name}`,
    html: `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1a1a1a;max-width:480px"><p>${escape(text)}</p><p><a href="${escape(url)}" style="font-weight:bold;color:#1a1a1a">${escape(button)}</a></p><p>${escape(brand.name)}</p></div>`,
  }
}
