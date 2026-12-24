'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireAdmin } from '@/lib/session'
import { saveSettings, saveTool } from '@/lib/settings'
import { isToolId } from '@/tools'

export async function setTool(id: string, on: boolean) {
  await requireAdmin()
  if (!isToolId(id)) return
  await saveTool(id, on === true)
  revalidatePath('/', 'layout')
}

/** `typed` keeps what was filled in when it was not saved. */
type LimitState = { message: string; ok: boolean; typed?: string }

export async function setAiLimit(_: LimitState, form: FormData): Promise<LimitState> {
  await requireAdmin()
  const limit = z.coerce.number().int().min(0).max(100_000).safeParse(form.get('limit') || undefined)
  if (!limit.success) return { ok: false, message: 'Enter a whole number from 0 to 100000.', typed: String(form.get('limit') ?? '') }
  await saveSettings({ aiMonthlyLimit: limit.data })
  revalidatePath('/settings')
  return { ok: true, message: 'Saved' }
}
