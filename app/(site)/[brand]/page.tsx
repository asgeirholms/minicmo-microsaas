import Link from 'next/link'
import { ToolArt, artBackground } from '@/components/tool-art'
import { requireBrand } from '@/lib/session'
import { getSettings } from '@/lib/settings'
import { tools } from '@/tools'

export default async function Home({ params }: { params: Promise<{ brand: string }> }) {
  const { brand } = await requireBrand((await params).brand)
  const { toolsOff } = await getSettings()
  const on = tools.filter((tool) => !toolsOff.includes(tool.id))
  return (
    <>
      <div className="flex flex-col gap-2.5">
        <h1>What do you want to make?</h1>
        <p className="lead">Everything here already uses the {brand.name} logo, colours and fonts.</p>
      </div>
      {on.length === 0 && <p className="panel">No tools are turned on yet. An admin can turn them on in Settings.</p>}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-6">
        {on.map((tool, i) => (
          <Link key={tool.id} href={`/${brand.id}/${tool.id}`} className={`flex flex-col overflow-hidden rounded-[18px] bg-panel text-ink no-underline ${i === 0 ? 'col-span-full' : ''}`}>
            <div aria-hidden inert className={`flex h-[210px] items-center justify-center overflow-hidden ${artBackground[tool.id]}`}><ToolArt tool={tool.id} brand={brand} /></div>
            <div className="flex flex-col gap-1 px-6 pt-5 pb-6">
              <h2>{tool.name}</h2>
              <p className="text-muted">{tool.about}</p>
            </div>
          </Link>
        ))}
      </div>
    </>
  )
}
