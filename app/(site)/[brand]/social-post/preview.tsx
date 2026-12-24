'use client'
import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { photoRect, type Brand, type PhotoPlace, type PostDesign } from '@/lib/design'
import { sizes, type SizeId } from '@/lib/sizes'

type Shown = { design: PostDesign; size: SizeId; brand: Brand; values: Record<string, string>; places?: Record<string, PhotoPlace> }

/** The real design at full size, made smaller with CSS. The export uses the same design code. */
function Scaled({ design, size, scale, ...rest }: Shown & { scale: number }) {
  const { width, height } = sizes[size]
  return (
    <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: '0 0' }}>
      <design.Look size={size} width={width} height={height} {...rest} />
    </div>
  )
}

export function Thumbnail({ box, ...shown }: Shown & { box: number }) {
  const { width, height } = sizes[shown.size]
  const scale = box / Math.max(width, height)
  return (
    <span aria-hidden className="block overflow-hidden" style={{ width: width * scale, height: height * scale }}>
      <Scaled {...shown} scale={scale} />
    </span>
  )
}

export function Preview({ onMove, ...shown }: Shown & { onMove: (field: string, to: { x: number; y: number }) => void }) {
  const { width, height, name } = sizes[shown.size]
  const frame = useRef<HTMLDivElement>(null)
  const drag = useRef<{ field: string; startX: number; startY: number; from: PhotoPlace; roomX: number; roomY: number } | null>(null)
  const [scale, setScale] = useState(0)

  useLayoutEffect(() => {
    const node = frame.current!
    const measure = () => setScale(node.clientWidth / width)
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(node)
    return () => watch.disconnect()
  }, [width])

  function start(event: PointerEvent<HTMLDivElement>) {
    // Text or a stamp may lie on top of the photo, so look through everything under the finger.
    const box = document.elementsFromPoint(event.clientX, event.clientY).map((node) => node.closest<HTMLElement>('[data-photo]')).find(Boolean)
    const field = box?.dataset.photo
    const from = field && shown.places?.[field]
    if (!box || !field || !from || event.button !== 0) return
    const full = photoRect(box.offsetWidth, box.offsetHeight, from)
    drag.current = { field, from, startX: event.clientX, startY: event.clientY, roomX: (full.width - box.offsetWidth) * scale, roomY: (full.height - box.offsetHeight) * scale }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function move(event: PointerEvent) {
    if (!drag.current) return
    const { field, from, startX, startY, roomX, roomY } = drag.current
    const share = (now: number, moved: number, room: number) => (room > 0 ? Math.min(1, Math.max(0, now - moved / room)) : now)
    onMove(field, { x: share(from.x, event.clientX - startX, roomX), y: share(from.y, event.clientY - startY, roomY) })
  }

  const stop = () => { drag.current = null }

  return (
    <div
      ref={frame}
      role="img"
      aria-label={`Preview: ${shown.design.name}, ${name}`}
      className={`overflow-hidden select-none ${shown.places ? '[&_[data-photo]]:cursor-move [&_[data-photo]]:touch-none' : ''}`}
      style={{ width: `min(100%, 600px, calc(68svh * ${width / height}))`, aspectRatio: `${width} / ${height}` }}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={stop}
      onPointerCancel={stop}
      onDragStart={(event) => event.preventDefault()}
    >
      {scale > 0 && <Scaled {...shown} scale={scale} />}
    </div>
  )
}
