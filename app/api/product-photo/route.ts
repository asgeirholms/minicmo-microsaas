import { z } from 'zod'
import { answerWithAi, askForPicture, pictureType, readInput } from '@/lib/ai'
import { moods, shapes } from '@/lib/scene'
import { requireToolApi } from '@/lib/session'
import { scenes } from '@/scenes'
import { prompt } from './prompt'

export const maxDuration = 180

const MAX_REQUEST = 4_200_000 // hosts such as Vercel refuse requests over 4.5 MB

const Input = z.object({
  photo: z
    .string()
    .max(MAX_REQUEST)
    .regex(/^data:image\/\w+;base64,/)
    .transform((url) => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'))
    .refine((bytes) => pictureType(bytes)),
  scene: z.enum(scenes.map((scene) => scene.id)),
  mood: z.string().refine((id): id is keyof typeof moods => Object.hasOwn(moods, id)),
  shape: z.string().refine((id): id is keyof typeof shapes => Object.hasOwn(shapes, id)),
})

export async function POST(request: Request) {
  const { person, refused } = await requireToolApi(request, 'product-photo')
  if (refused) return refused
  const { input, refused: wrong } = await readInput(request, MAX_REQUEST, Input)
  if (wrong) return wrong
  const scene = scenes.find((scene) => scene.id === input.scene)!
  return answerWithAi(person, 'product-photo', async () => {
    const { bytes, type } = await askForPicture(prompt(scene.prompt, moods[input.mood].prompt), input.photo, shapes[input.shape].ratio)
    return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': type, 'Cache-Control': 'no-store' } })
  })
}
