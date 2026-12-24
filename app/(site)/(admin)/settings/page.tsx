import type { Metadata } from 'next'
import { Switches } from '@/components/switches'
import { postDesigns } from '@/designs/posts'
import { aiUsedThisMonth } from '@/lib/ai-limit'
import { brandIds, getBrand } from '@/lib/brand'
import { hasAiKey } from '@/lib/env'
import { lookOf } from '@/lib/look'
import { requireAdmin } from '@/lib/session'
import { getSettings } from '@/lib/settings'
import { tools } from '@/tools'
import { setTool } from './actions'
import { LimitForm } from './limit-form'

export const metadata: Metadata = { title: 'Settings' }

export default async function SettingsPage() {
  await requireAdmin()
  const [brands, settings, used] = await Promise.all([Promise.all(brandIds.map(getBrand)), getSettings(), aiUsedThisMonth()])
  const about = { 'social-post': `${postDesigns.length} designs. Add more in Claude Code.`, 'post-text': 'Uses your Google Gemini key.', signature: 'Add designs in Claude Code.', 'product-photo': 'Uses your Google Gemini key.' }
  return (
    <>
      <h1>Settings</h1>
      <div className="flex flex-wrap items-start gap-10">
        <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-6">
          {brands.map((brand) => brand && (
            <section key={brand.id} style={lookOf(brand)} className="panel flex min-w-0 flex-col gap-6 font-sans text-ink">
              <h2>{brands.length > 1 ? brand.name : 'Brand'}</h2>
              <div className="flex flex-wrap items-center gap-4 rounded-xl bg-white p-6 text-[1.75rem] leading-tight font-bold">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={brand.logo} alt={brand.logoHasName ? brand.name : ''} className="max-h-[60px] max-w-full object-contain" />
                {!brand.logoHasName && brand.name}
              </div>
              <ul className="flex flex-wrap gap-x-7 gap-y-4">
                {(Object.keys(brand.colors) as (keyof typeof brand.colors)[]).map((id) => (
                  <li key={id} className="flex items-center gap-3">
                    <span className="size-11 rounded-[10px] border border-[#c4cac8]" style={{ background: brand.colors[id] }} />
                    <span className="text-[0.9375rem] leading-snug"><strong>{brand.colorNames[id]}</strong><br />{brand.colors[id]}</span>
                  </li>
                ))}
              </ul>
              <p><span className="text-[2.125rem] leading-tight font-bold">{brand.font}</span><br /><span className="text-muted">Headings and text</span></p>
              <p className="text-muted">{brand.source}. To change it, open the project in Claude Code and say <strong className="text-ink">refresh the brand</strong>.</p>
            </section>
          ))}
        </div>
        <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-10">
          <section className="flex flex-col gap-2">
            <h2>Tools your staff can use</h2>
            <Switches save={setTool} items={tools.map((tool) => ({ id: tool.id, label: tool.name, about: about[tool.id], on: !settings.toolsOff.includes(tool.id) }))} />
          </section>
          <section className="flex flex-col gap-4">
            <h2>AI</h2>
            {hasAiKey()
              ? <p><strong>Google Gemini key is set.</strong><br /><span className="text-muted">It is stored in your hosting settings and is never shown here.</span></p>
              : <p><strong>No Google Gemini key yet.</strong><br /><span className="text-muted">Post text and Product photos need one. Add GEMINI_API_KEY to your hosting settings.</span></p>}
            <LimitForm limit={settings.aiMonthlyLimit} />
            <p className="text-muted">{used} of {settings.aiMonthlyLimit} used this month. Failed tries do not count.</p>
          </section>
        </div>
      </div>
    </>
  )
}
