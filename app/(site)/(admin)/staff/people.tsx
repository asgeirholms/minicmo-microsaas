'use client'
import { useRef, useState } from 'react'
import { WaitButton } from '@/components/wait-button'
import { tryAgain } from '@/lib/keep-form'
import { remove } from './actions'

export type Row = { id: string; name: string; email: string; role: string; lastSignIn: string; isMe: boolean }

export function People({ people }: { people: Row[] }) {
  const [message, setMessage] = useState('')
  const table = useRef<HTMLDivElement>(null)
  const th = 'bg-tint px-4 py-3 text-left text-[0.9375rem] font-semibold'
  const td = 'border-t border-line px-4 py-3.5 text-left'
  const removed = (who: string) => {
    setMessage(`${who} was removed.`)
    table.current?.focus()
  }
  return (
    <div className="flex flex-col gap-3">
      <div ref={table} className="overflow-x-auto rounded-[14px] border border-line" tabIndex={0} role="region" aria-label="People with access">
        <table className="w-full min-w-[820px] border-collapse">
          <thead><tr>{['Name', 'Email', 'Role', 'Last signed in', 'Access'].map((name) => <th key={name} scope="col" className={th}>{name}</th>)}</tr></thead>
          <tbody>
            {people.map((person) => (
              <tr key={person.id}>
                <th scope="row" className={`${td} font-semibold break-words`}>{person.name || <span className="font-normal text-muted">No name yet</span>}</th>
                <td className={`${td} break-all`}>{person.email}</td>
                <td className={td}>{person.role}</td>
                <td className={td}>{person.lastSignIn}</td>
                <td className={td}>{person.isMe ? 'You' : <Remove id={person.id} who={person.name || person.email} onStart={() => setMessage('')} onRemoved={removed} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p role="status" className="font-semibold break-words text-strong empty:hidden">{message}</p>
    </div>
  )
}

function Remove({ id, who, onStart, onRemoved }: { id: string; who: string; onStart: () => void; onRemoved: (who: string) => void }) {
  const [asking, setAsking] = useState<boolean | null>(null) // null until the first press, so the page does not take the focus
  const [error, setError] = useState<string | null>(null)
  const [waiting, setWaiting] = useState(false)
  async function yes() {
    setWaiting(true)
    try {
      const problem = await remove(id)
      if (!problem) return onRemoved(who)
      setError(problem)
    } catch {
      setError(`Not removed. ${tryAgain}`)
    }
    setWaiting(false)
    setAsking(false)
  }
  if (asking)
    return (
      <div className="flex flex-wrap gap-2">
        <WaitButton type="button" autoFocus className="btn-quiet border-danger bg-danger text-[0.9375rem] text-white" waiting={waiting} onClick={yes} aria-label={`Yes, remove ${who}`}>{waiting ? 'Removing' : 'Yes, remove'}</WaitButton>
        <WaitButton type="button" className="btn-quiet text-[0.9375rem]" waiting={waiting} onClick={() => setAsking(false)}>Keep</WaitButton>
      </div>
    )
  return (
    <>
      <button type="button" autoFocus={asking === false} className="btn-quiet text-[0.9375rem] text-danger" onClick={() => { onStart(); setError(null); setAsking(true) }} aria-label={`Remove ${who}`}>Remove</button>
      <span role="alert" className="ml-2 text-danger">{error}</span>
    </>
  )
}
