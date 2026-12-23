'use client'
import { toPng } from 'html-to-image'
import { useEffect } from 'react'
import { postDesigns } from '@/designs/posts'
import type { Brand } from '@/lib/design'
import { texts, type TextId } from '@/lib/samples'
import { sizeIds, sizes } from '@/lib/sizes'

declare global {
  interface Window { capturePost?: (design: string, size: string) => Promise<string> }
}

/** Full-size copies outside the screen, so the browser export can be compared with the server export. */
export function Capture({ brand, text }: { brand: Brand; text: TextId }) {
  useEffect(() => {
    window.capturePost = async (design, size) => {
      await document.fonts.ready
      const node = document.getElementById(`${design}-${size}`)!
      const { width, height } = sizes[size as keyof typeof sizes]
      return toPng(node, { width, height, pixelRatio: 1 })
    }
  }, [])
  const values = { ...texts[text], photo: '/sample/photo.jpg' }
  return (
    <div className="offscreen" aria-hidden="true">
      {postDesigns.flatMap((design) =>
        sizeIds.map((size) => (
          <div key={`${design.id}-${size}`} id={`${design.id}-${size}`} style={{ width: sizes[size].width, height: sizes[size].height }}>
            <design.Look size={size} width={sizes[size].width} height={sizes[size].height} brand={brand} values={values} />
          </div>
        )),
      )}
    </div>
  )
}
