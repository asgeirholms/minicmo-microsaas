'use client'
import { createContext, useContext, useState, type ReactNode, type SetStateAction } from 'react'

const Drafts = createContext<Map<string, unknown>>(new Map())

/** Keeps unfinished work while a person moves between brands and tools. It is gone after signing out or loading the page again. */
export function DraftsProvider({ children }: { children: ReactNode }) {
  const [kept] = useState(() => new Map<string, unknown>())
  return <Drafts value={kept}>{children}</Drafts>
}

/** Like useState, but the value is still there when the person comes back. Also saves an answer that arrives after they left. */
export function useDraft<T>(key: string, start: T) {
  const kept = useContext(Drafts)
  const now = () => (kept.has(key) ? (kept.get(key) as T) : start)
  const [value, show] = useState<T>(now)
  const set = (next: SetStateAction<T>) => {
    const changed = typeof next === 'function' ? (next as (now: T) => T)(now()) : next
    kept.set(key, changed)
    show(changed)
  }
  return [value, set] as const
}
