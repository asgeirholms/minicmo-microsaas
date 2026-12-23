'use client'
import { useActionState, useState } from 'react'
import { WaitButton } from '@/components/wait-button'
import { requestLink, type SignInState } from './actions'

const start: SignInState = { step: 'ask', email: '' }

export function SignInForm({ brandName, inbox }: { brandName: string; inbox: boolean }) {
  const [state, act, waiting] = useActionState(requestLink, start)
  const [again, setAgain] = useState<SignInState | null>(null) // the answer the person went back from
  if (state.step === 'sent' && again !== state)
    return (
      <div className="flex flex-col gap-5" role="status">
        <h1>Check your email</h1>
        <p className="lead">If <span className="break-all">{state.email}</span> has access, a sign-in link is on its way. It works once and expires in 15 minutes.</p>
        {inbox && <a href="/dev-inbox" className="btn">Open the test inbox</a>}
        <button type="button" className="btn-quiet min-h-12" onClick={() => setAgain(state)}>Use another email</button>
      </div>
    )
  return (
    <form action={act} className="flex flex-col gap-5" noValidate>
      <h1>Sign in to the {brandName} toolbox</h1>
      <p className="lead">Enter your work email. We send you a link, so there is no password to remember.</p>
      <label className="field">
        Work email
        <input name="email" type="email" autoComplete="email" required defaultValue={state.email} aria-invalid={!!state.error} aria-describedby="email-error" className="input" />
      </label>
      <p id="email-error" role="alert" className="font-semibold text-danger empty:hidden">{state.error}</p>
      <WaitButton className="btn" waiting={waiting}>{waiting ? 'Sending' : 'Email me a sign-in link'}</WaitButton>
    </form>
  )
}
