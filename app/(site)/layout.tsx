import Link from 'next/link'
import { Menu } from '@/components/menu'
import { getBrand } from '@/lib/brand'
import { requirePerson } from '@/lib/session'
import { getSettings } from '@/lib/settings'
import { tools } from '@/tools'
import { signOut } from '../sign-in/actions'

// Draws the frame. It does not protect the pages in it: every page checks sign-in itself.
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const person = await requirePerson()
  const [brand, { toolsOff }] = await Promise.all([getBrand(), getSettings()])
  const items = [
    { href: '/', label: 'Tools' },
    ...tools.filter((tool) => !toolsOff.includes(tool.id)).map((tool) => ({ href: `/${tool.id}`, label: tool.menu })),
    ...(person.role === 'admin' ? [{ href: '/staff', label: 'Staff' }, { href: '/settings', label: 'Settings' }] : []),
  ]
  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-7 gap-y-2 px-6 py-3">
          <Link href="/" className="flex min-h-11 items-center gap-2.5 text-lg font-bold text-ink no-underline">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={brand.logo} alt={brand.logoHasName ? brand.name : ''} className="h-[30px] w-auto" />
            {!brand.logoHasName && brand.name}
          </Link>
          <Menu items={items} />
          <div className="flex items-center gap-3 text-[0.9375rem] text-muted">
            <span className="break-all">{person.name || person.email.split('@')[0]}{person.role === 'admin' && ', admin'}</span>
            <form action={signOut}><button className="min-h-11 px-1 font-semibold text-strong underline">Sign out</button></form>
          </div>
        </div>
      </header>
      <main className="mx-auto flex max-w-[1200px] flex-col gap-8 px-6 pt-10 pb-16">{children}</main>
    </>
  )
}
