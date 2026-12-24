'use client'
import { useEffect, useRef, useState } from 'react'

export type Photos = { before: string; after: ImageBitmap; scene: string }

function draw(canvas: HTMLCanvasElement, photo: ImageBitmap, mark: boolean) {
  canvas.width = photo.width
  canvas.height = photo.height
  const pen = canvas.getContext('2d')!
  pen.drawImage(photo, 0, 0)
  if (!mark) return
  const size = Math.round(Math.sqrt(photo.width * photo.height) * 0.032)
  pen.font = `600 ${size}px ${getComputedStyle(canvas).fontFamily}`
  const text = 'Made with AI'
  const width = pen.measureText(text).width + size * 1.4
  const height = size * 2
  const x = photo.width - width - size
  const y = photo.height - height - size
  pen.fillStyle = '#14201f'
  pen.beginPath()
  pen.roundRect(x, y, width, height, size * 0.4)
  pen.fill()
  pen.fillStyle = '#fff'
  pen.textBaseline = 'middle'
  pen.fillText(text, x + size * 0.7, y + height / 2)
}

/** Before and after. The canvas is exactly the picture that gets downloaded. */
export function Result({ photos, mark }: { photos: Photos; mark: boolean }) {
  const { before, after, scene } = photos
  const canvas = useRef<HTMLCanvasElement>(null)
  const [position, setPosition] = useState(35)
  const [type, setType] = useState('jpeg')
  const [message, setMessage] = useState('')
  useEffect(() => draw(canvas.current!, after, mark), [after, mark])

  function download() {
    canvas.current!.toBlob(
      (file) => {
        if (!file) return setMessage('The photo could not be saved. Try the other file type.')
        const link = document.createElement('a')
        link.href = URL.createObjectURL(file)
        link.download = `product-${scene}.${type === 'png' ? 'png' : 'jpg'}`
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
        setMessage('')
      },
      `image/${type}`,
      0.92,
    )
  }

  const ratio = after.width / after.height
  return (
    <>
      <div className="relative mx-auto overflow-hidden rounded-lg bg-white" style={{ aspectRatio: ratio, width: `min(100%, ${70 * ratio}vh)` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={before} alt="Your photo before" className="absolute inset-0 size-full object-contain" />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${position}%)` }}>
          <canvas ref={canvas} role="img" aria-label="Your product in the new scene" className="size-full" />
        </div>
        <div className="absolute inset-y-0 -ml-0.5 w-1 bg-accent" style={{ left: `${position}%` }} />
      </div>
      <label className="field">Drag to compare before and after<input type="range" min={0} max={100} value={position} onChange={(e) => setPosition(Number(e.target.value))} className="h-11 w-full accent-strong" /></label>
      <p className="font-semibold">Check that the product and its label look right before you use the photo.</p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="field">File type<select value={type} onChange={(e) => setType(e.target.value)} className="input"><option value="jpeg">JPEG, smaller file</option><option value="png">PNG, best quality</option></select></label>
        <button type="button" className="btn" onClick={download}>Download photo</button>
      </div>
      <p role="alert" className="font-semibold text-danger empty:hidden">{message}</p>
    </>
  )
}
