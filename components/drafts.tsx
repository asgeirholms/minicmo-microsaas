'use client'
import { createContext, useContext, useState, useSyncExternalStore, type ReactNode, type SetStateAction } from 'react'

function makeStore() {
  const kept = new Map<string, unknown>()
  const listeners = new Set<() => void>()
  return {
    get: (key: string) => kept.get(key),
    set(key: string, value: unknown) {
      kept.set(key, value)
      for (const listener of listeners) listener()
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
  }
}

const Drafts = createContext(makeStore())

/** Keeps unfinished work while a person moves between brands and tools. It is gone after signing out or loading the page again. */
export function DraftsProvider({ children }: { children: ReactNode }) {
  const [store] = useState(makeStore)
  return <Drafts value={store}>{children}</Drafts>
}

/**
 * Like useState, but the value is still there when the person comes back. An answer that arrives after they left, or
 * after they came back, is shown too. Set it to undefined to go back to `start`.
 */
export function useDraft<T>(key: string, start: T) {
  const store = useContext(Drafts)
  const read = (value: unknown) => (value === undefined ? start : (value as T))
  const value = read(useSyncExternalStore(store.subscribe, () => store.get(key), () => undefined))
  const set = (next: SetStateAction<T> | undefined) => store.set(key, typeof next === 'function' ? (next as (now: T) => T)(read(store.get(key))) : next)
  return [value, set] as const
}
