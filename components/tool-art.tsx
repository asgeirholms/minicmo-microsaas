import { postDesigns } from '@/designs/posts'
import type { Brand } from '@/lib/design'
import { forBrand } from '@/lib/for-brand'
import { sampleValues } from '@/lib/samples'
import type { ToolId } from '@/tools'

const TILE = 168

/** The picture on a tool's card on the home page, drawn in the company's own brand. */
export function ToolArt({ tool, brand }: { tool: ToolId; brand: Brand }) {
  const c = brand.colors
  if (tool === 'social-post')
    return (
      <div className="flex h-[168px] flex-wrap justify-center gap-7 overflow-hidden">
        {forBrand(postDesigns, brand.id).filter((design) => design.sizes.includes('square')).slice(0, 4).map(({ id, fields, Look }) => (
          <div key={id} style={{ width: TILE, height: TILE, overflow: 'hidden' }}>
            <div style={{ width: 1080, height: 1080, transform: `scale(${TILE / 1080})`, transformOrigin: '0 0' }}>
              <Look size="square" width={1080} height={1080} brand={brand} values={sampleValues({ fields })} />
            </div>
          </div>
        ))}
      </div>
    )
  if (tool === 'post-text')
    return (
      <svg width="280" height="146" viewBox="0 0 250 130">
        <path d="M12 0H190Q202 0 202 12V56Q202 68 190 68H40L20 86V68H12Q0 68 0 56V12Q0 0 12 0Z" fill={c.paper} />
        <path d="M18 24H176M18 44H130" stroke={c.ink} strokeWidth="8" />
        <rect x="70" y="80" width="180" height="50" rx="12" fill={c.accent} />
        <path d="M88 98H230M88 114H180" stroke={c.ink} strokeWidth="7" />
      </svg>
    )
  if (tool === 'signature')
    return (
      <div className="flex items-center gap-4 rounded-[10px] bg-white px-6 py-5 text-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={brand.logo} alt="" className="max-h-14 max-w-24 object-contain" />
        <div>
          <strong className="text-[1.0625rem]">Anna Berg</strong>
          <br />
          Marketing manager
          <br />
          <span className="font-semibold text-strong">{brand.website}</span>
        </div>
      </div>
    )
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/sample/photo.jpg" alt="" className="size-full object-cover" />
  )
}

export const artBackground: Record<ToolId, string> = { 'social-post': 'bg-soft', 'post-text': 'bg-primary', signature: 'bg-tint', 'product-photo': 'bg-panel' }
