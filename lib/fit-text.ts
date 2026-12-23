import metrics from '../brand/font-metrics.json'

export type Weight = 400 | 600 | 700
const widths = metrics as unknown as Record<string, Record<string, number>>

/** Width of a text in pixels. Unknown letters count as wide, so text never ends up too big. */
export function textWidth(text: string, size: number, weight: Weight): number {
  let sum = 0
  for (const char of text) sum += widths[weight][char.codePointAt(0)!] ?? 1000
  return (sum / 1000) * size
}

function wrap(text: string, size: number, weight: Weight, maxWidth: number) {
  const lines: string[] = []
  let line = ''
  let brokeWord = false
  for (const word of text.trim().split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (textWidth(next, size, weight) <= maxWidth) {
      line = next
      continue
    }
    if (line) lines.push(line)
    line = ''
    for (const char of word) {
      if (line && textWidth(line + char, size, weight) > maxWidth) {
        lines.push(line)
        line = ''
        brokeWord = true
      }
      line += char
    }
  }
  if (line) lines.push(line)
  return { lines, brokeWord }
}

export type Fit = { size: number; lines: string[]; lineHeight: number; weight: Weight; fits: boolean }

/** Evens out the lines, so no short word is left alone. Never adds a line or splits a word. */
function balance(lines: string[], size: number, weight: Weight, maxWidth: number) {
  if (lines.length < 2) return lines
  let best = lines
  let low = maxWidth / 2
  let high = maxWidth
  while (high - low > 1) {
    const middle = (low + high) / 2
    const next = wrap(lines.join(' '), size, weight, middle)
    if (next.lines.length === lines.length && !next.brokeWord) {
      best = next.lines
      high = middle
    } else low = middle
  }
  return best
}

/** Finds the biggest size where the text fits the box. Words are split only if nothing else fits. */
export function fitText(
  text: string,
  box: { width: number; height: number; max: number; min: number; weight: Weight; lineHeight?: number; oneLine?: boolean },
): Fit {
  const lineHeight = box.lineHeight ?? 1.12
  const width = box.width * 0.98 // room for small differences in letter spacing
  if (box.oneLine) {
    // One line is better than bigger text on two lines, for example in a price.
    for (let size = Math.floor(box.max); size >= box.min; size--)
      if (size * lineHeight <= box.height && textWidth(text.trim(), size, box.weight) <= width)
        return { size, lines: [text.trim()], lineHeight, weight: box.weight, fits: true }
  }
  let split: Fit | null = null
  for (let size = Math.floor(box.max); size >= box.min; size--) {
    const { lines, brokeWord } = wrap(text, size, box.weight, width)
    if (lines.length * size * lineHeight > box.height) continue
    const fit = { size, lines, lineHeight, weight: box.weight, fits: true }
    if (!brokeWord) return { ...fit, lines: balance(lines, size, box.weight, width) }
    split ??= fit
  }
  if (split) return split
  const size = Math.floor(box.min)
  return { size, lines: wrap(text, size, box.weight, width).lines, lineHeight, weight: box.weight, fits: false }
}
