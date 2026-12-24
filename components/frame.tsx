import Link from 'next/link'
import { signOut } from '@/app/sign-in/actions'
import { brandNames } from '@/lib/brand'
import type { Brand } from '@/lib/design'
import { lookOf } from '@/lib/look'
import type { Person } from '@/lib/session'
import { getSettings } from '@/lib/settings'
import { tools } from '@/tools'
import { BrandSwitch } from './brand-switch'
import { Menu } from './menu'

/** The header and the look of one brand. It protects nothing: every page checks sign-in itself. */
export async function Frame({ person, brand, brandIds, children }: { person: Person; brand: Brand; brandIds: string[]; children: React.ReactNode }) {
  const { toolsOff } = await getSettings()
  const home = `/${brand.id}`
  const items = [
    { href: home, label: 'Tools', exact: true },
    ...tools.filter((tool) => !toolsOff.includes(tool.id)).map((tool) => ({ href: `${home}/${tool.id}`, label: tool.menu })),
    ...(person.role === 'admin' ? [{ href: '/staff', label: 'Staff' }, { href: '/settings', label: 'Settings' }] : []),
  ]
  return (
    <div style={lookOf(brand)} className="min-h-dvh font-sans text-ink">
      <header className="border-b border-line">
        {brandIds.length > 1 && <BrandSwitch brands={brandNames(brandIds)} current={brand.id} toolIds={tools.map((tool) => tool.id)} />}
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-7 gap-y-2 px-6 py-3">
          <Link href={home} className="flex min-h-11 items-center gap-2.5 text-lg font-bold text-ink no-underline">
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
    </div>
  )
}
