'use client'
import type { ComponentProps } from 'react'

/** A button that ignores presses while it waits. Unlike `disabled`, it keeps the keyboard focus. */
export function WaitButton({ waiting, onClick, ...props }: ComponentProps<'button'> & { waiting: boolean }) {
  return <button {...props} aria-disabled={waiting || undefined} onClick={(event) => (waiting ? event.preventDefault() : onClick?.(event))} />
}
