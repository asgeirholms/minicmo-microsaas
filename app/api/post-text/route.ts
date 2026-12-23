import { z } from 'zod'
import { MAX_NEWS, places } from '@/app/(site)/post-text/places'
import { answerWithAi, askForTexts, readInput } from '@/lib/ai'
import { getBrand } from '@/lib/brand'
import { requireToolApi } from '@/lib/session'
import { prompt, rules } from './prompt'

export const maxDuration = 60

const Input = z.object({
  news: z.string().trim().min(1).max(MAX_NEWS),
  places: z.array(z.enum(places)).min(1).max(places.length),
})

export async function POST(request: Request) {
  const { person, refused } = await requireToolApi(request, 'post-text')
  if (refused) return refused
  const { input, refused: wrong } = await readInput(request, 20_000, Input)
  if (wrong) return wrong
  const chosen = places.filter((place) => input.places.includes(place))
  const brand = await getBrand()
  return answerWithAi(person, 'post-text', async () => Response.json({ texts: await askForTexts(rules(brand, chosen), prompt(input.news), chosen) }))
}
