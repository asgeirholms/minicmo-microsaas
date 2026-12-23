'use client'
import { useActionState } from 'react'
import { WaitButton } from '@/components/wait-button'
import { confirmLink } from '../actions'

export function ConfirmForm({ brandName, token }: { brandName: string; token: string }) {
  const [state, act, waiting] = useActionState(confirmLink, { failed: !token })
  if (state.failed)
    return (
      <div className="flex flex-col gap-5" role="alert">
        <h1>This link no longer works</h1>
        <p className="lead">It was already used, or it is older than 15 minutes. Ask for a new one.</p>
        <a href="/sign-in" className="btn">Get a new link</a>
      </div>
    )
  return (
    <form action={act} className="flex flex-col gap-5">
      <h1>Welcome to the {brandName} toolbox</h1>
      <p className="lead">Press the button to finish signing in on this device.</p>
      <input type="hidden" name="token" value={token} />
      <WaitButton className="btn" waiting={waiting}>{waiting ? 'Signing in' : 'Sign in'}</WaitButton>
    </form>
  )
}
