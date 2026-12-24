'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

/** Shown when a person can use more than one brand. Switching keeps the tool that is open, and what was typed in it. */
export function BrandSwitch({ brands, current, toolIds }: { brands: { id: string; name: string }[]; current: string; toolIds: string[] }) {
  const [, , tool = ''] = usePathname().split('/')
  const rest = toolIds.includes(tool) ? `/${tool}` : ''
  useEffect(() => {
    // So the next visit starts with the same brand. The server only uses it when the person may use that brand.
    // Coming back to a tab counts too. Staff and Settings have no brand in their address, so they follow the tab in use.
    const remember = () => {
      if (!document.hidden) document.cookie = `brand=${current}; path=/; max-age=31536000; samesite=lax`
    }
    remember()
    window.addEventListener('focus', remember)
    document.addEventListener('visibilitychange', remember)
    return () => {
      window.removeEventListener('focus', remember)
      document.removeEventListener('visibilitychange', remember)
    }
  }, [current])
  return (
    <nav aria-label="Brand" className="border-b border-line bg-panel">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-1 px-6 py-1.5 text-[0.9375rem]">
        <span className="mr-2 text-muted">Brand</span>
        {brands.map(({ id, name }) => (
          <Link key={id} href={`/${id}${rest}`} aria-current={id === current ? 'true' : undefined} className={`flex min-h-11 items-center rounded-lg px-4 no-underline ${id === current ? 'bg-primary font-bold text-on-primary' : 'text-ink hover:bg-tint'}`}>
            {name}
          </Link>
        ))}
      </div>
    </nav>
  )
}
