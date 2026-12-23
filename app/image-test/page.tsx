import { postDesigns } from '@/designs/posts'
import { getBrand } from '@/lib/brand'
import { textIds, texts, type TextId } from '@/lib/samples'
import { sizeIds, sizes } from '@/lib/sizes'
import { notFound } from 'next/navigation'
import { Capture } from './capture'
import './image-test.css'

const names: Record<TextId, string> = { short: 'Short text', long: 'Longest text', icelandic: 'Icelandic' }

export default async function ImageTest({ searchParams }: { searchParams: Promise<{ text?: string; compare?: string }> }) {
  if (process.env.IMAGE_TEST !== 'on') notFound()
  const query = await searchParams
  const text: TextId = query.text && Object.hasOwn(texts, query.text) ? (query.text as TextId) : 'short'
  return (
    <main className="image-test">
      <h1>16 sample posts</h1>
      <nav aria-label="Text length">
        {textIds.map((id) => (
          <a key={id} href={`?text=${id}`} aria-current={id === text ? 'page' : undefined}>{names[id]}</a>
        ))}
      </nav>
      {postDesigns.map((design) => (
        <section key={design.id}>
          <h2>{design.name}</h2>
          <div className="row">
            {sizeIds.map((size) => (
              <figure key={size}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/image-test/${design.id}/${size}?text=${text}`} alt={`${design.name}, ${sizes[size].name}`} width={sizes[size].width} height={sizes[size].height} />
                <figcaption>{sizes[size].name}, {sizes[size].width} x {sizes[size].height}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
      {query.compare !== undefined && <Capture brand={await getBrand()} text={text} />}
    </main>
  )
}
