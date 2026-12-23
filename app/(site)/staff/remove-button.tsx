'use client'
import { useState, useTransition } from 'react'
import { remove } from './actions'

export function RemoveButton({ id, who }: { id: string; who: string }) {
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [waiting, start] = useTransition()
  const yes = () => start(async () => {
    try {
      setError(await remove(id))
    } catch {
      setError('Not removed. Try again.')
    }
    setAsking(false)
  })
  if (asking)
    return (
      <div className="flex flex-wrap gap-2">
        <button type="button" autoFocus className="btn-quiet border-danger bg-danger text-[0.9375rem] text-white" disabled={waiting} onClick={yes} aria-label={`Yes, remove ${who}`}>{waiting ? 'Removing' : 'Yes, remove'}</button>
        <button type="button" className="btn-quiet text-[0.9375rem]" disabled={waiting} onClick={() => setAsking(false)}>Keep</button>
      </div>
    )
  return (
    <>
      <button type="button" className="btn-quiet text-[0.9375rem] text-danger" onClick={() => setAsking(true)} aria-label={`Remove ${who}`}>Remove</button>
      <span role="alert" className="ml-2 text-danger">{error}</span>
    </>
  )
}
