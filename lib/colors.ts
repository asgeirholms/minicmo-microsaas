const parts = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

function luminance(hex: string) {
  const [r, g, b] = parts(hex).map((part) => {
    const c = part / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Contrast between two colours, from 1 to 21. Text needs at least 4.5. */
export function contrast(a: string, b: string) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (light + 0.05) / (dark + 0.05)
}

/** Picks the first colour that is readable on the background, or the most readable one. */
export function readableOn(background: string, options: string[]) {
  return options.find((c) => contrast(c, background) >= 4.5) ?? [...options].sort((a, b) => contrast(b, background) - contrast(a, background))[0]
}

/** A light version of a colour: 0.1 is ten percent of it on white. */
export function tint(hex: string, amount: number) {
  return `#${parts(hex).map((part) => Math.round(part * amount + 255 * (1 - amount)).toString(16).padStart(2, '0')).join('')}`
}
