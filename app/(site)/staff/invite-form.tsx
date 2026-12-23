'use client'
import { useActionState } from 'react'
import { invitePerson } from './actions'

export function InviteForm() {
  const [state, act, waiting] = useActionState(invitePerson, { email: '', message: '', ok: true })
  return (
    <form action={act} noValidate className="panel flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-4">
        <label className="field flex-[3_1_260px]">Invite by email<input name="email" type="email" required autoComplete="off" placeholder="name@company.com" defaultValue={state.email} className="input" /></label>
        <label className="field flex-[1_1_140px]">Role<select name="role" defaultValue="staff" className="input"><option value="staff">Staff</option><option value="admin">Admin</option></select></label>
        <button className="btn" disabled={waiting}>{waiting ? 'Sending' : 'Send invite'}</button>
      </div>
      <p role="status" className={`font-semibold empty:hidden ${state.ok ? 'text-strong' : 'text-danger'}`}>{state.message}</p>
    </form>
  )
}
