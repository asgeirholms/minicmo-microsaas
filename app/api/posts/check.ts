import { z } from 'zod'
import { postDesigns } from '@/designs/posts'
import { checkLetters, type Brand, type PhotoPlace, type PostDesign } from '@/lib/design'
import { forBrand } from '@/lib/for-brand'
import type { SizeId } from '@/lib/sizes'

/** Hosts such as Vercel refuse requests over 4.5 MB, so the page never sends more than this. */
export const MAX_REQUEST = 4_400_000
const MAX_PHOTO = 4_100_000
const MAX_SIDE = 2500

/** Reads width and height from the file itself. Null when it is not a real JPG or PNG. */
function photoSize(address: string) {
  const [, type, base64] = /^data:image\/(jpeg|png);base64,([A-Za-z0-9+/]+={0,2})$/.exec(address) ?? []
  if (!base64) return null
  const file = Buffer.from(base64, 'base64')
  if (type === 'png') {
    if (file.length < 24 || file.toString('latin1', 0, 8) !== '\x89PNG\r\n\x1a\n' || file.toString('latin1', 12, 16) !== 'IHDR') return null
    return { width: file.readUInt32BE(16), height: file.readUInt32BE(20) }
  }
  if (file.length < 4 || file.readUInt16BE(0) !== 0xffd8) return null
  // A JPG is a row of parts: FF, a type, a length. Types C0 to CF hold the size, except C4, C8 and CC. DA starts the picture.
  // Anything unusual is refused, because the image library could read another size than we do.
  let size: { width: number; height: number } | null = null
  for (let at = 2; at + 9 <= file.length; ) {
    if (file[at] !== 0xff) return null
    const part = file[at + 1]
    if (part === 0xda) return size
    const length = file.readUInt16BE(at + 2)
    if (part < 0xc0 || (part >= 0xd0 && part <= 0xd9) || part === 0xff || length < 2) return null
    if (part <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(part)) {
      if (size || part > 0xc2) return null
      size = { width: file.readUInt16BE(at + 7), height: file.readUInt16BE(at + 5) }
    }
    at += 2 + length
  }
  return null
}

const side = z.number().int().min(1).max(MAX_SIDE)
const share = z.number().min(0).max(1)
const place = z.strictObject({ naturalWidth: side, naturalHeight: side, x: share, y: share, zoom: z.number().min(1).max(4) })

function bodyFor(design: PostDesign) {
  const photos = design.fields.filter((field) => field.type === 'photo')
  const value = (field: PostDesign['fields'][number]) =>
    // Not z.string().max(): it counts an emoji as one letter, while the browser counts two or more.
    field.type === 'text' ? z.string().refine((text) => text.length <= field.maxLength) : field.type === 'choice' ? z.enum(field.options) : z.string().max(MAX_PHOTO)
  return z
    .strictObject({
      brand: z.string(), // checked before this, against what the person may use
      design: z.literal(design.id),
      size: z.enum(design.sizes),
      values: z.strictObject(Object.fromEntries(design.fields.map((field) => [field.id, value(field)]))),
      places: z.strictObject(Object.fromEntries(photos.map((field) => [field.id, place]))),
    })
    .superRefine(({ values, places }, ctx) => {
      for (const { id } of photos) {
        const found = photoSize(values[id])
        if (found?.width !== places[id].naturalWidth || found.height !== places[id].naturalHeight) ctx.addIssue({ code: 'custom', path: ['values', id], message: 'Not a photo of this size' })
      }
    })
}

type Post = { design: PostDesign; size: SizeId; values: Record<string, string>; places: Record<string, PhotoPlace> }

/** Checks a request against the design's own fields. Photos must be in the request itself, so the server never fetches an address. */
export function checkPost(body: unknown, brand: Brand): { post: Post; error?: never } | { post?: never; error: string } {
  const design = forBrand(postDesigns, brand.id).find(({ id }) => id === (body as { design?: unknown } | null)?.design)
  if (!design) return { error: 'This design does not exist any more. Reload the page.' }
  const result = bodyFor(design).safeParse(body)
  if (!result.success) {
    const field = design.fields.find(({ id }) => id === result.error.issues[0].path[1])
    return { error: field ? `Check the field "${field.label}" and try again.` : 'Something went wrong. Reload the page and try again.' }
  }
  const { size, places } = result.data
  const values: Record<string, string> = { ...result.data.values }
  for (const field of design.fields) if (field.type === 'text') values[field.id] = checkLetters(values[field.id], brand).text
  return { post: { design, size, values, places } }
}
