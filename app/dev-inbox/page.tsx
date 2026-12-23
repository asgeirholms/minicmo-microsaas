import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { devInbox, usesDevInbox } from '@/lib/email'

export const metadata: Metadata = { title: 'Test inbox' }
export const dynamic = 'force-dynamic'

// Only exists with `pnpm dev` and no email key. A live site answers "not found".
export default function DevInbox() {
  if (!usesDevInbox()) notFound()
  const emails = devInbox()
  return (
    <main className="mx-auto flex max-w-[720px] flex-col gap-6 px-6 py-10">
      <h1>Test inbox</h1>
      <p className="lead">Emails stay here while you work on your own computer. Nothing is sent.</p>
      {emails.length === 0 && <p className="panel">No emails yet. If you just asked for a link, load this page again. An address without access gets no email.</p>}
      {emails.map((email, i) => {
        const url = email.text.match(/https?:\S+/)?.[0]
        return (
          <article key={i} className="panel flex flex-col gap-3">
            <p className="text-muted">To {email.to}, {email.at.toLocaleTimeString('en-GB')}</p>
            <h2>{email.subject}</h2>
            <p>{email.text.split('\n')[0]}</p>
            {url && <a href={url} className="btn self-start">Open the link</a>}
          </article>
        )
      })}
    </main>
  )
}
