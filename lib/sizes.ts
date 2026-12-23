export const sizes = {
  square: { name: 'Square', width: 1080, height: 1080 },
  portrait: { name: 'Portrait', width: 1080, height: 1350 },
  story: { name: 'Story', width: 1080, height: 1920 },
  wide: { name: 'Wide', width: 1200, height: 630 },
} as const

export type SizeId = keyof typeof sizes
export const sizeIds = Object.keys(sizes) as SizeId[]
