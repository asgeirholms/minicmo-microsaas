'use client'
import { useActionState } from 'react'
import { WaitButton } from '@/components/wait-button'
import { keepForm, tryAgain } from '@/lib/keep-form'
import { invitePerson } from './actions'

const send = keepForm(invitePerson, (form) => ({ email: String(form.get('email')), role: String(form.get('role')), ok: false, message: `Not sent. ${tryAgain}` }))

export function InviteForm() {
  const [state, act, waiting] = useActionState(send, { email: '', role: 'staff', message: '', ok: true })
  return (
    <form action={act} noValidate className="panel flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-4">
        <label className="field flex-[3_1_260px]">Invite by email<input name="email" type="email" required autoComplete="off" placeholder="name@company.com" defaultValue={state.email} className="input" /></label>
        <label className="field flex-[1_1_140px]">Role<select key={state.role} name="role" defaultValue={state.role} className="input"><option value="staff">Staff</option><option value="admin">Admin</option></select></label>
        <WaitButton className="btn" waiting={waiting}>{waiting ? 'Sending' : 'Send invite'}</WaitButton>
      </div>
      <p role="status" className={`font-semibold break-words empty:hidden ${state.ok ? 'text-strong' : 'text-danger'}`}>{state.message}</p>
    </form>
  )
}
