'use client'
import { useState, useTransition } from 'react'

export type Switch = { id: string; label: string; about: string; on: boolean }

/** Checkboxes that save as soon as you change them. A change that could not be saved goes back. */
export function Switches({ items, save }: { items: Switch[]; save: (id: string, on: boolean) => Promise<void> }) {
  const [on, setOn] = useState(() => Object.fromEntries(items.map((item) => [item.id, item.on])))
  const [message, setMessage] = useState('')
  const [waiting, start] = useTransition()
  const change = (id: string, value: boolean) => {
    setOn((now) => ({ ...now, [id]: value }))
    setMessage('')
    start(async () => {
      try {
        await save(id, value)
        setMessage('Saved')
      } catch {
        setOn((now) => ({ ...now, [id]: !value }))
        setMessage('Not saved. Check your connection and try again.')
      }
    })
  }
  return (
    <div>
      {items.map((item) => (
        <label key={item.id} className="flex items-start gap-3.5 border-b border-line py-3.5 last-of-type:border-0">
          <input type="checkbox" className="check" checked={on[item.id]} aria-disabled={waiting || undefined} onChange={(e) => !waiting && change(item.id, e.target.checked)} />
          <span className="min-w-0 break-words"><strong>{item.label}</strong><br /><span className="text-muted">{item.about}</span></span>
        </label>
      ))}
      <p role="status" className="min-h-6 text-[0.9375rem] text-muted">{message}</p>
    </div>
  )
}
