const plain: Record<string, string> = { þ: 'th', ð: 'd', æ: 'ae', ø: 'o', œ: 'oe', ß: 'ss', ł: 'l', đ: 'd', ı: 'i' }

/** For example "brekka-coffee-headline-square.png". Only letters that every computer accepts. */
export function fileName(company: string, design: string, size: string) {
  const safe = company
    .toLowerCase()
    .replace(/[þðæøœßłđı]/g, (letter) => plain[letter])
    .normalize('NFD')
    .replace(/\p{Mark}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
  return `${[safe, design, size].filter(Boolean).join('-')}.png`
}
