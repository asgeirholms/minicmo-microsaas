'use client'
import { useActionState } from 'react'
import { setAiLimit } from './actions'

export function LimitForm({ limit }: { limit: number }) {
  const [state, act, waiting] = useActionState(setAiLimit, { ok: true, message: '' })
  return (
    <form action={act} noValidate className="flex flex-col gap-2">
      <div className="flex items-end gap-3">
        <label className="field">Most AI results per month, for everyone together<input key={limit} name="limit" type="number" min={0} max={100000} defaultValue={limit} className="input max-w-40" /></label>
        <button className="btn-quiet min-h-12" disabled={waiting}>Save</button>
      </div>
      <p role="status" className={`empty:hidden ${state.ok ? 'text-muted' : 'font-semibold text-danger'}`}>{state.message}</p>
    </form>
  )
}
