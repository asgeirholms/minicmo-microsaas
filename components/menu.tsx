'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function Menu({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname()
  return (
    <nav aria-label="Main" className="flex flex-auto flex-wrap gap-1">
      {items.map(({ href, label }) => {
        const here = href === '/' ? path === '/' : path.startsWith(href)
        return (
          <Link key={href} href={href} aria-current={here ? 'page' : undefined} className={`flex min-h-11 items-center rounded-lg px-3 no-underline ${here ? 'bg-tint font-bold text-strong' : 'text-ink hover:bg-panel'}`}>
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
