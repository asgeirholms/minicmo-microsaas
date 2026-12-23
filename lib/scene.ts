export type Scene = {
  /** The same as the folder name. */
  id: string
  /** Lower numbers come first. */
  order?: number
  name: string
  /** One short line for staff. */
  about: string
  /** What the AI should show around the product. Staff never see this. */
  prompt: string
  /** The small preview: any CSS background, such as a colour or a gradient. */
  preview: string
}

export const moods = {
  bright: { name: 'Bright', prompt: 'Bright, fresh daylight with light, clean colours.' },
  warm: { name: 'Warm', prompt: 'Warm, golden light with a cosy feeling.' },
  calm: { name: 'Calm', prompt: 'Soft, even light with quiet, muted colours.' },
} as const

export const shapes = {
  square: { name: 'Square', ratio: '1:1' },
  portrait: { name: 'Portrait', ratio: '4:5' },
  story: { name: 'Story', ratio: '9:16' },
  wide: { name: 'Wide', ratio: '16:9' },
} as const
