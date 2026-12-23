import { unstable_rethrow } from 'next/navigation'

/** Also fits a server error, or a page that was open while the site was updated. */
export const tryAgain = 'Check your connection and try again. If it keeps happening, load the page again.'

/**
 * Runs a form's server action. When that fails, the page stays and shows this answer instead.
 * These forms need JavaScript. Sign-in does not use this, so it works without.
 */
export function keepForm<State>(action: (state: State, form: FormData) => Promise<State>, failed: (form: FormData) => State) {
  return async (state: State, form: FormData) => {
    try {
      return await action(state, form)
    } catch (error) {
      unstable_rethrow(error) // lets a redirect to the sign-in page through
      return failed(form)
    }
  }
}

export const notSaved = `Not saved. ${tryAgain}`
