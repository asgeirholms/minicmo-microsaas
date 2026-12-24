import type { CSSProperties } from 'react'
import { readableOn, tint } from './colors'
import type { Brand } from './design'

/** For pages that belong to no brand. */
const plain = { primary: '#2b3438', accent: '#2b3438', soft: '#e7ebea', ink: '#14201f', paper: '#ffffff' }

/** The brand's colours and font, for app/globals.css. */
export function lookOf(brand: Pick<Brand, 'colors' | 'font'> | null) {
  const colors = brand?.colors ?? plain
  const tinted = tint(colors.primary, 0.11) // the darkest background that --brand-strong and --brand-ink are used on
  return {
    '--brand-font': brand ? `"${brand.font}"` : 'system-ui',
    '--brand-primary': colors.primary,
    '--brand-on-primary': readableOn(colors.primary, ['#ffffff', colors.ink, '#000000']),
    '--brand-accent': colors.accent,
    '--brand-soft': colors.soft,
    '--brand-ink': readableOn(tinted, [colors.ink, '#000000']),
    '--brand-paper': colors.paper,
    '--brand-strong': readableOn(tinted, [colors.primary, colors.ink, '#000000']),
    '--brand-tint': tinted,
    '--brand-panel': tint(colors.primary, 0.06),
  } as CSSProperties
}
