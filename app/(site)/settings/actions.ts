'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireAdmin } from '@/lib/session'
import { getSettings, saveSettings } from '@/lib/settings'
import { isToolId } from '@/tools'

export async function setTool(id: string, on: boolean) {
  await requireAdmin()
  if (!isToolId(id)) return
  const { toolsOff } = await getSettings()
  const others = toolsOff.filter((tool) => tool !== id)
  await saveSettings({ toolsOff: on === true ? others : [...others, id] })
  revalidatePath('/', 'layout')
}

export async function setAiLimit(_: { message: string; ok: boolean }, form: FormData) {
  await requireAdmin()
  const limit = z.coerce.number().int().min(0).max(100_000).safeParse(form.get('limit') || undefined)
  if (!limit.success) return { ok: false, message: 'Enter a whole number from 0 to 100000.' }
  await saveSettings({ aiMonthlyLimit: limit.data })
  revalidatePath('/settings')
  return { ok: true, message: 'Saved' }
}
