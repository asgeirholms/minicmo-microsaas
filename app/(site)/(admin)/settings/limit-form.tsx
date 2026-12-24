'use client'
import { useActionState } from 'react'
import { WaitButton } from '@/components/wait-button'
import { keepForm, notSaved } from '@/lib/keep-form'
import { setAiLimit } from './actions'

const save = keepForm(setAiLimit, (form) => ({ ok: false, message: notSaved, typed: String(form.get('limit')) }))

export function LimitForm({ limit }: { limit: number }) {
  const [state, act, waiting] = useActionState(save, { ok: true, message: '' })
  return (
    <form action={act} noValidate className="flex flex-col gap-2">
      <div className="flex items-end gap-3">
        <label className="field">Most AI results per month, for everyone together<input key={limit} name="limit" type="number" min={0} max={100000} defaultValue={state.typed ?? limit} className="input max-w-40" /></label>
        <WaitButton className="btn-quiet min-h-12" waiting={waiting}>Save</WaitButton>
      </div>
      <p role="status" className={`empty:hidden ${state.ok ? 'text-muted' : 'font-semibold text-danger'}`}>{state.message}</p>
    </form>
  )
}
