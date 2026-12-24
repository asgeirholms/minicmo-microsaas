import { postDesigns } from '@/designs/posts'
import { brandIds, brandNames } from '@/lib/brand'
import { forBrand } from '@/lib/for-brand'
import { textIds, texts, type TextId } from '@/lib/samples'
import { sizes } from '@/lib/sizes'
import { notFound } from 'next/navigation'
import './image-test.css'

const names: Record<TextId, string> = { short: 'Short text', long: 'Longest text', icelandic: 'Icelandic' }

export default async function ImageTest({ searchParams }: { searchParams: Promise<{ text?: string; brand?: string }> }) {
  if (process.env.IMAGE_TEST !== 'on') notFound()
  const query = await searchParams
  const text: TextId = query.text && Object.hasOwn(texts, query.text) ? (query.text as TextId) : 'short'
  const brand = brandIds.find((id) => id === query.brand) ?? brandIds[0]
  return (
    <main className="image-test">
      <h1>Every design in every size</h1>
      {brandIds.length > 1 && (
        <nav aria-label="Brand">
          {brandNames(brandIds).map(({ id, name }) => <a key={id} href={`?brand=${id}&text=${text}`} aria-current={id === brand ? 'page' : undefined}>{name}</a>)}
        </nav>
      )}
      <nav aria-label="Text length">
        {textIds.map((id) => (
          <a key={id} href={`?brand=${brand}&text=${id}`} aria-current={id === text ? 'page' : undefined}>{names[id]}</a>
        ))}
      </nav>
      {forBrand(postDesigns, brand).map((design) => (
        <section key={design.id}>
          <h2>{design.name}</h2>
          <div className="row">
            {design.sizes.map((size) => (
              <figure key={size}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/image-test/${design.id}/${size}?brand=${brand}&text=${text}`} alt={`${design.name}, ${sizes[size].name}`} width={sizes[size].width} height={sizes[size].height} />
                <figcaption>{sizes[size].name}, {sizes[size].width} x {sizes[size].height}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </main>
  )
}
