'use client'
import { useActionState, useEffect, useMemo, useRef, useState } from 'react'
import { useDraft } from '@/components/drafts'
import { WaitButton } from '@/components/wait-button'
import { signatureDesigns } from '@/designs/signatures'
import type { Brand } from '@/lib/design'
import { keepForm, notSaved } from '@/lib/keep-form'
import { forBrand } from '@/lib/for-brand'
import { signatureText, type SignaturePerson } from '@/lib/signature'
import { saveDetails } from './actions'

async function copy(html: string, text: string) {
  if (window.ClipboardItem && navigator.clipboard?.write) {
    const blob = (type: string, value: string) => new Blob([value], { type })
    return navigator.clipboard.write([new ClipboardItem({ 'text/html': blob('text/html', html), 'text/plain': blob('text/plain', text) })])
  }
  // Older browsers: take over one ordinary copy and put both versions on it.
  let done = false
  const fill = (e: ClipboardEvent) => {
    e.clipboardData?.setData('text/html', html)
    e.clipboardData?.setData('text/plain', text)
    e.preventDefault()
    done = true
  }
  document.addEventListener('copy', fill)
  document.execCommand('copy')
  document.removeEventListener('copy', fill)
  if (!done) throw new Error('The browser did not allow copying.')
}

/** Shows the signature as an email would, cut off from the styles and scripts of this site. */
function Preview({ html }: { html: string }) {
  const [height, setHeight] = useState(140)
  const watching = useRef<ResizeObserver>(null)
  return (
    <iframe
      title="Preview of your signature"
      sandbox="allow-same-origin"
      srcDoc={`<!doctype html><meta charset="utf-8"><base target="_blank"><body style="margin:0;background:#ffffff;display:flow-root">${html}</body>`}
      className="block w-full border-0 bg-white"
      style={{ height }}
      ref={(frame) => {
        if (!frame) return
        const measure = () => {
          const body = frame.contentDocument?.body
          if (!body?.firstChild) return
          watching.current?.disconnect()
          watching.current = new ResizeObserver(() => setHeight(Math.max(body.scrollHeight, body.offsetHeight)))
          watching.current.observe(body)
        }
        frame.addEventListener('load', measure)
        measure() // it may have loaded before the page was ready
        return () => {
          frame.removeEventListener('load', measure)
          watching.current?.disconnect()
        }
      }}
    />
  )
}

export function SignatureForm({ saved, signInEmail, brand, logoUrl, onThisComputer }: { saved: SignaturePerson; signInEmail: string; brand: Brand; logoUrl: string; onThisComputer: boolean }) {
  const designs = forBrand(signatureDesigns, brand.id)
  const save = useMemo(() => keepForm(saveDetails.bind(null, brand.id), () => ({ ok: false, message: notSaved })), [brand.id])
  const [person, setPerson] = useDraft(`signature/details/${brand.id}`, saved)
  const [designId, setDesignId] = useDraft(`signature/design/${brand.id}`, designs[0].id)
  const [copied, setCopied] = useState<boolean | null>(null)
  const [state, act, waiting] = useActionState(save, { ok: true, message: '' })
  const [edited, setEdited] = useState(false)
  const design = designs.find((d) => d.id === designId)!
  useEffect(() => {
    // Once they are saved, follow the saved details again. The name may change under another brand.
    if ((['name', 'jobTitle', 'phone', 'email'] as const).every((id) => person[id].trim() === saved[id])) setPerson(undefined)
    // Runs only when new saved details arrive, not while typing.
  }, [saved])
  const html = design.html({ person, brand, logoUrl })

  const field = (id: 'name' | 'jobTitle' | 'phone' | 'email', label: string, maxLength: number, autoComplete: string) => (
    <label className="field">
      {label}
      <input
        name={id}
        type={id === 'phone' ? 'tel' : id === 'email' ? 'email' : 'text'}
        maxLength={maxLength}
        autoComplete={autoComplete}
        value={person[id]}
        onChange={(e) => {
          setPerson({ ...person, [id]: e.target.value })
          setCopied(null)
          setEdited(true)
        }}
        className="input"
      />
    </label>
  )

  return (
    <div className="flex flex-wrap items-start gap-8">
      <form action={act} onSubmit={() => setEdited(false)} noValidate className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
        <fieldset className="flex min-w-0 flex-wrap gap-2">
          <legend className="mb-2 text-[0.9375rem] font-semibold">Design</legend>
          {designs.map((d) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={d.id === designId}
              onClick={() => {
                setDesignId(d.id)
                setCopied(null)
              }}
              className={d.id === designId ? 'btn-quiet border-primary bg-primary text-on-primary' : 'btn-quiet'}
            >
              {d.name}
            </button>
          ))}
        </fieldset>
        {field('name', 'Name', 100, 'name')}
        {field('jobTitle', 'Job title', 100, 'organization-title')}
        {field('phone', 'Phone', 40, 'tel')}
        <div className="flex flex-col gap-1.5">
          {field('email', 'Email', 255, 'email')}
          <p className="text-[0.9375rem] text-muted">Shown in the signature. You still sign in with <span className="break-all">{signInEmail}</span>.</p>
        </div>
        <WaitButton className="btn-quiet min-h-12 self-start" waiting={waiting}>Save my details</WaitButton>
        <p role="status" className="font-semibold text-strong empty:hidden">{waiting ? 'Saving' : !edited && state.ok ? state.message : ''}</p>
        {!waiting && !state.ok && <p role="alert" className="font-semibold text-danger">{state.message}</p>}
      </form>

      <div className="flex min-w-0 flex-[2_1_520px] flex-col gap-5">
        <div className="panel max-sm:p-3">
          <div className="flex flex-col gap-6 rounded-[10px] bg-white p-7 max-sm:p-4">
            <p className="text-muted">Hi Erik,<br />Your order is ready. See you on Thursday.</p>
            <Preview html={html} />
          </div>
        </div>
        {onThisComputer && html.includes(logoUrl) && <p className="text-muted">This site runs on your computer only. Other people will see the logo once the site is online.</p>}
        <button type="button" className="btn self-start" onClick={() => copy(html, signatureText(person, brand)).then(() => setCopied(true), () => setCopied(false))}>
          Copy signature
        </button>
        <p role="status" className="font-semibold text-strong empty:hidden">{copied && 'Copied. Now paste it into your email program.'}</p>
        {copied === false && <p role="alert" className="font-semibold text-danger">Could not copy. Select the signature above and copy it yourself.</p>}
        <h2>Add it to your email</h2>
        <dl className="flex max-w-[62ch] flex-col gap-3 text-[1.0625rem] text-muted">
          <div>
            <dt className="font-semibold text-ink">Gmail</dt>
            <dd>Open Settings, then See all settings. Under Signature, make a new one, paste and save the changes.</dd>
          </div>
          <div>
            <dt className="font-semibold text-ink">Outlook</dt>
            <dd>Open Settings, then Accounts, then Signatures. In classic Outlook, open File, Options, Mail, then Signatures. Paste and save.</dd>
          </div>
        </dl>
      </div>
    </div>
  )
}
