import { renderPost } from '@/lib/render-post'
import { brandOf, requireToolApi } from '@/lib/session'
import { checkPost, MAX_REQUEST } from './check'

export const maxDuration = 30

export async function POST(request: Request) {
  const { person, refused } = await requireToolApi(request, 'social-post')
  if (refused) return refused
  const refuse = (status: number, error: string) => Response.json({ error }, { status })

  const text = await readText(request)
  if (text === null) return refuse(413, 'The photo is too large to send. Choose a smaller one.')
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return refuse(400, 'Something went wrong. Reload the page and try again.')
  }
  const brand = await brandOf(person, String((body as { brand?: unknown } | null)?.brand))
  if (!brand) return refuse(404, 'You cannot use this brand. Reload the page.')
  const { post, error } = checkPost(body, brand)
  if (!post) return refuse(400, error)
  const { design, size, values, places } = post

  try {
    const image = await renderPost(brand, { ...design, Look: (props) => <design.Look {...props} places={places} /> }, size, values)
    return new Response(await image.arrayBuffer(), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'private, no-store' } })
  } catch (problem) {
    console.error(`Could not draw the post ${design.id}, ${size}:`, problem)
    return refuse(500, 'The picture could not be made. Try another photo or text.')
  }
}

/** Stops reading as soon as the request is too large. */
async function readText(request: Request) {
  if (Number(request.headers.get('content-length')) > MAX_REQUEST) return null
  const parts: Uint8Array[] = []
  let size = 0
  for await (const part of request.body ?? []) {
    size += part.length
    if (size > MAX_REQUEST) return null
    parts.push(part)
  }
  return Buffer.concat(parts).toString('utf8')
}
