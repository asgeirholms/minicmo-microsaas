'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useDraft } from '@/components/drafts'
import { SignInLink, signedOut } from '@/components/signed-out'
import { WaitButton } from '@/components/wait-button'
import { MAX_NEWS, places, type Place } from './places'

export function PostTextForm({ brandId, left, problem }: { brandId: string; left: string; problem: string | null }) {
  const router = useRouter()
  const [news, setNews] = useDraft('post-text/news', '')
  const [chosen, setChosen] = useDraft<Place[]>('post-text/places', [...places])
  const [texts, setTexts] = useDraft<Partial<Record<Place, string>>>(`post-text/texts/${brandId}`, {}) // each brand has its own voice
  const [waiting, setWaiting] = useDraft(`post-text/waiting/${brandId}`, false)
  const [error, setError] = useDraft(`post-text/error/${brandId}`, '')
  const [copied, setCopied] = useState<Place | null>(null)
  const written = places.filter((place) => texts[place] !== undefined)

  async function write(event: React.SubmitEvent) {
    event.preventDefault()
    if (!news.trim()) return setError('Write the news first.')
    if (!chosen.length) return setError('Pick at least one place to post.')
    setError('')
    setCopied(null)
    setWaiting(true)
    try {
      const response = await fetch('/api/post-text', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ brand: brandId, news, places: chosen }) })
      const answer = await response.json().catch(() => ({}))
      if (response.status === 401) setError(signedOut)
      else if (response.ok) setTexts((now) => ({ ...now, ...answer.texts }))
      else setError(answer.error ?? 'Something went wrong. Try again.')
      if (response.status !== 401) router.refresh() // shows how many are left now
    } catch {
      setError('No connection. Check your internet and try again.')
    }
    setWaiting(false)
  }

  async function copy(place: Place) {
    try {
      await navigator.clipboard.writeText(texts[place]!)
      setCopied(place)
      setError('')
    } catch {
      setError('Your browser did not allow copying. Select the text and copy it yourself.')
    }
  }

  return (
    <div className="flex flex-wrap items-start gap-8">
      <form onSubmit={write} noValidate className="flex min-w-0 flex-[1_1_300px] flex-col gap-5">
        <label className="field">
          What is the news?
          <textarea rows={6} maxLength={MAX_NEWS} value={news} onChange={(e) => setNews(e.target.value)} aria-describedby="news-help" className="input resize-y" />
          <span id="news-help" className="font-normal text-muted">Include dates, times and prices. {news.length} of {MAX_NEWS} characters.</span>
        </label>
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-2 text-[0.9375rem] font-semibold">Where will you post it?</legend>
          {places.map((place) => {
            const on = chosen.includes(place)
            return (
              <button key={place} type="button" aria-pressed={on} onClick={() => setChosen(on ? chosen.filter((p) => p !== place) : [...chosen, place])} className={`btn-quiet ${on ? 'border-primary bg-primary text-on-primary' : ''}`}>
                {place}
              </button>
            )
          })}
        </fieldset>
        {problem && <p className="panel p-4 font-semibold">{problem}</p>}
        <WaitButton className="btn" waiting={waiting} disabled={Boolean(problem)}>{waiting ? 'Writing' : 'Write the text'}</WaitButton>
        <p role="alert" className="font-semibold text-danger empty:hidden">{error}{error === signedOut && <> <SignInLink /></>}</p>
        <p className="text-[0.9375rem] text-muted">{left}</p>
      </form>
      <div className="panel flex min-w-0 flex-[2_1_480px] flex-col gap-5 max-sm:p-4">
        <p role="status" className="font-semibold empty:hidden">{waiting ? 'Writing your text. This can take up to a minute.' : copied ? `${copied} text copied.` : written.length > 0 && !error ? 'Your text is ready. You can change it here.' : ''}</p>
        {written.length === 0 && !waiting && <p className="text-muted">Your text shows up here. You can change it before you copy it.</p>}
        {written.map((place) => (
          <section key={place} className="flex flex-col gap-3 rounded-xl bg-white p-5 max-sm:p-4">
            <div className="flex items-center justify-between gap-3">
              <h2>{place}</h2>
              <button type="button" className="btn-quiet" onClick={() => copy(place)} aria-label={`Copy ${place} text`}>{copied === place ? 'Copied' : 'Copy'}</button>
            </div>
            <textarea
              aria-label={`${place} text`}
              rows={5}
              value={texts[place]}
              onChange={(e) => {
                setCopied(null)
                setTexts((now) => ({ ...now, [place]: e.target.value }))
              }}
              className="input field-sizing-content min-h-36 resize-y"
            />
          </section>
        ))}
        {written.length > 0 && <p className="font-semibold">Check names, dates, times and prices before you post. The AI can get them wrong.</p>}
      </div>
    </div>
  )
}
