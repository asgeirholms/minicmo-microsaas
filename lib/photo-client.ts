'use client'

/** Makes a photo small enough to send. Hosts such as Vercel refuse requests over 4.5 MB. Returns a JPEG data address. */
export async function shrinkPhoto(file: File, longestSide = 2000, maxBytes = 3_000_000): Promise<string> {
  let picture: ImageBitmap
  try {
    picture = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('This file could not be opened as a photo. Use a JPG, PNG or WebP file.')
  }
  try {
    for (let side = longestSide, quality = 0.88; ; side *= 0.8, quality = Math.max(0.6, quality - 0.08)) {
      const scale = Math.min(1, side / Math.max(picture.width, picture.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(picture.width * scale))
      canvas.height = Math.max(1, Math.round(picture.height * scale))
      const pen = canvas.getContext('2d')!
      pen.fillStyle = '#fff' // JPEG has no see-through parts
      pen.fillRect(0, 0, canvas.width, canvas.height)
      pen.drawImage(picture, 0, 0, canvas.width, canvas.height)
      const url = canvas.toDataURL('image/jpeg', quality)
      if (url.length * 0.75 <= maxBytes || side < 400) return url
    }
  } finally {
    picture.close()
  }
}
