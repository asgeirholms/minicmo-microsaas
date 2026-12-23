import 'server-only'
import { ApiError, GoogleGenAI, ThinkingLevel, type GenerateContentConfig, type Part } from '@google/genai'
import type { ZodType } from 'zod'
import type { ToolId } from '@/tools'
import { AiLimitReached, aiUsedThisMonth, withAiLimit } from './ai-limit'
import { hasAiKey } from './env'
import { withinLimit } from './rate-limit'
import type { Person } from './session'
import { getSettings } from './settings'

// The only file that talks to Google. To use another AI service, change this file.

// Google's stable models, checked on 2026-12-23: https://aistudio.google.com/docs/deprecations
// Neither had a shutdown date. Set GEMINI_TEXT_MODEL or GEMINI_IMAGE_MODEL to use another one.
const textModel = () => process.env.GEMINI_TEXT_MODEL || 'gemini-3.8-flash'
const imageModel = () => process.env.GEMINI_IMAGE_MODEL || 'gemini-nano-banana-3'

// Both must stay below maxDuration in the API routes.
const TEXT_SECONDS = 45
const IMAGE_SECONDS = 150

const MAX_PICTURE_BYTES = 4_000_000 // hosts such as Vercel refuse answers over 4.5 MB

export type AiCode = 'limit' | 'no-key' | 'busy' | 'blocked' | 'failed'
const statuses: Record<AiCode, number> = { limit: 429, 'no-key': 503, busy: 503, blocked: 422, failed: 502 }

class AiError extends Error {
  constructor(readonly code: AiCode, readonly status?: number) {
    super(code)
  }
}

function messageFor(code: AiCode, role: Person['role']) {
  const admin = role === 'admin'
  if (code === 'no-key') return admin ? 'The Google Gemini key is missing or does not work. Set GEMINI_API_KEY in your hosting settings, then publish the site again.' : 'This tool is not ready yet. Ask your admin to check the Google Gemini key.'
  if (code === 'limit') return `The AI limit for this month is reached. ${admin ? 'Raise it in Settings' : 'Ask your admin to raise it'}, or wait until next month.`
  if (code === 'busy') return 'The AI service is busy or slow right now. Wait a minute and try again.'
  if (code === 'blocked') return 'The AI service did not accept this. Change it and try again.'
  return 'The AI gave no result we can use. Try again.'
}

const refuse = (status: number, code: AiCode, error: string) => Response.json({ error, code }, { status })

/** For the pages: what is left this month, and why the tool cannot be used right now, if so. */
export async function aiStatus(role: Person['role']) {
  const [{ aiMonthlyLimit }, used] = await Promise.all([getSettings(), aiUsedThisMonth()])
  const left = Math.max(0, aiMonthlyLimit - used)
  const problem = !hasAiKey() ? 'no-key' : left === 0 ? 'limit' : null
  return { left: `${left} of ${aiMonthlyLimit} AI results left this month, for everyone together.`, problem: problem && messageFor(problem, role) }
}

/** Reads and checks what the browser sent. Stops reading as soon as it is too large. */
export async function readInput<T>(request: Request, maxBytes: number, schema: ZodType<T>): Promise<{ input: T; refused?: never } | { input?: never; refused: Response }> {
  const tooLarge = () => ({ refused: refuse(413, 'failed', 'This is too large to send. Use a smaller photo or a shorter text.') })
  if (Number(request.headers.get('content-length')) > maxBytes) return tooLarge()
  const chunks: Uint8Array[] = []
  let size = 0
  let json: unknown
  try {
    for await (const chunk of request.body ?? []) {
      size += chunk.length
      if (size > maxBytes) return tooLarge()
      chunks.push(chunk)
    }
    json = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    json = undefined
  }
  const checked = schema.safeParse(json)
  return checked.success ? { input: checked.data } : { refused: refuse(400, 'failed', 'Something is missing or not right. Check the form and try again.') }
}

/** Runs one AI call within the limits. Check the input before this. Every error becomes a safe answer. */
export async function answerWithAi(person: Person, tool: ToolId, call: () => Promise<Response>) {
  try {
    if (!hasAiKey()) throw new AiError('no-key')
    if (!(await withinLimit(`ai:${person.id}`, 10, 1))) return refuse(429, 'busy', 'That was many tries in a row. Wait a minute and try again.')
    return await withAiLimit(person.id, tool, call)
  } catch (error) {
    const code = error instanceof AiLimitReached ? 'limit' : error instanceof AiError ? error.code : 'failed'
    // Never log the error itself: it can hold the key or what people wrote.
    if (code !== 'limit') console.error(`AI call failed: ${tool}, ${code}${error instanceof AiError ? (error.status ? `, status ${error.status}` : '') : `, ${(error as Error).name}`}`)
    return refuse(statuses[code], code, messageFor(code, person.role))
  }
}

async function ask(model: string, parts: Part[], seconds: number, config: GenerateContentConfig) {
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    vertexai: false,
    httpOptions: {
      ...(process.env.GEMINI_BASE_URL && { baseUrl: process.env.GEMINI_BASE_URL }),
      retryOptions: { attempts: 1 }, // a second try could cost twice
    },
  })
  const answer = await ai.models
    .generateContent({ model, contents: [{ role: 'user', parts }], config: { ...config, abortSignal: AbortSignal.timeout(seconds * 1000) } })
    .catch((error: unknown) => {
      if (!(error instanceof ApiError)) throw new AiError('busy') // no connection, or too slow
      const badKey = [401, 403].includes(error.status) || error.message.includes('API_KEY_INVALID')
      throw new AiError(badKey ? 'no-key' : [408, 429, 500, 502, 503, 504, 529].includes(error.status) ? 'busy' : 'failed', error.status)
    })
  const found = answer.candidates?.[0]
  const reason = found?.finishReason ?? ''
  if (answer.promptFeedback?.blockReason || /SAFETY|PROHIBITED|BLOCKLIST|SPII|RECITATION/.test(reason)) throw new AiError('blocked')
  if (reason !== 'STOP') throw new AiError('failed')
  return (found?.content?.parts ?? []).filter((part) => !part.thought)
}

/** Asks for one text per name, such as { Facebook: '...', LinkedIn: '...' }. */
export async function askForTexts(rules: string, prompt: string, names: string[]) {
  const parts = await ask(textModel(), [{ text: prompt }], TEXT_SECONDS, {
    systemInstruction: rules,
    maxOutputTokens: 8000,
    thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    responseMimeType: 'application/json',
    responseJsonSchema: { type: 'object', properties: Object.fromEntries(names.map((name) => [name, { type: 'string' }])), required: names },
  })
  let found: Record<string, unknown> | null
  try {
    found = JSON.parse(parts.map((part) => part.text ?? '').join(''))
  } catch {
    throw new AiError('failed')
  }
  return Object.fromEntries(
    names.map((name) => {
      const text = found?.[name]
      if (typeof text !== 'string' || !text.trim()) throw new AiError('failed')
      return [name, text.trim()]
    }),
  )
}

/** Changes a photo. Returns the new picture as bytes. */
export async function askForPicture(prompt: string, photo: Buffer, aspectRatio: string) {
  const parts = await ask(imageModel(), [{ inlineData: { mimeType: pictureType(photo)!, data: photo.toString('base64') } }, { text: prompt }], IMAGE_SECONDS, {
    responseModalities: ['IMAGE'],
    imageConfig: { aspectRatio, imageSize: '1K' }, // larger pictures can pass the size limit below
  })
  const data = parts.findLast((part) => part.inlineData?.data)?.inlineData?.data
  const bytes = Buffer.from(data ?? '', 'base64')
  const type = pictureType(bytes)
  if (!type || bytes.length > MAX_PICTURE_BYTES) throw new AiError('failed')
  return { bytes, type }
}

/** Looks at the first bytes, because a name or a label can say anything. */
export function pictureType(bytes: Buffer) {
  const start = bytes.toString('latin1', 0, 12)
  if (start.startsWith('\xff\xd8\xff')) return 'image/jpeg'
  if (start.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png'
  if (start.startsWith('RIFF') && start.endsWith('WEBP')) return 'image/webp'
  return null
}
