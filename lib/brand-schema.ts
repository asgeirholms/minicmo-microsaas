// The rules for brand.json. Used by "pnpm brand" and by the site itself.
import { z } from 'zod'

export const weights = [400, 600, 700] as const
export type Weight = (typeof weights)[number]

const text = z.string().trim().min(1, 'This is empty.')
const color = z.string().regex(/^#[0-9a-f]{6}$/i, 'Write a colour as # and six letters or numbers, such as #0E4A4F.')
const colorKeys = <T extends z.ZodType>(value: T) => z.strictObject({ primary: value, accent: value, soft: value, ink: value, paper: value })
const fontFiles = z
  .array(
    z
      .string()
      .regex(/\.(ttf|otf|woff)$/i, 'Use a TTF, OTF or WOFF font file. WOFF2 does not work in the images.')
      .regex(/^[\w-][\w.-]*(\/[\w-][\w.-]*)*$/, 'Rename the file: use only letters, numbers, dots and dashes. Start from the brand folder, such as fonts/name-400.woff.'),
  )
  .min(1, 'Add at least one font file, or remove this weight.')

export const brandSchema = z.strictObject({
  name: text,
  website: text.regex(/^[^\s/]+\.[^\s/]+(\/\S*)?$/, 'Write the address without https://, such as example.com.'),
  logo: z.enum(['logo.svg', 'logo.png'], 'Use logo.svg or logo.png.'),
  logoHasName: z.boolean().default(false), // true when the logo itself shows the company name
  /** Emails load the logo from here instead of from this site. Use it when brands must not be seen together. */
  logoUrl: z.url({ protocol: /^https$/, error: 'Write a full address that starts with https://.' }).refine((address) => !/\.svg$/i.test(new URL(address).pathname), 'Use a PNG or JPG. Email programs do not show SVG.').optional(),
  /** A photo for the sign-in page, such as sign-in.jpg in the public folder. Everyone can see it. Used when there is one brand. */
  signInPhoto: z.string().regex(/^[\w-]+\.(jpg|jpeg|png|webp)$/, 'Put the photo in the public folder and write only its name, such as sign-in.jpg. Use a JPG, PNG or WebP.').optional(),
  font: z.string().regex(/^[a-z][a-z0-9-]*( [a-z][a-z0-9-]*)*$/i, 'Use only letters and numbers, and start every word with a letter. Write "Source Sans Three", not "Source Sans 3".'),
  // The first file wins when two files have the same letter.
  fontFiles: z.strictObject({ 400: fontFiles.optional(), 600: fontFiles.optional(), 700: fontFiles.optional() }).refine((files) => weights.some((w) => files[w]), 'Add font files for at least one weight: 400, 600 or 700.'),
  colors: colorKeys(color),
  colorNames: colorKeys(text),
  voice: z.strictObject({ about: text, tone: z.array(text), do: z.array(text), avoid: z.array(text) }),
  source: text,
})
export type BrandFile = z.infer<typeof brandSchema>

const kinds: Record<string, string> = { string: 'text in quotes', array: 'a list in [ ]', object: 'a group in { }' }

/** Reads brand.json, or says in plain words what to fix. */
export function checkBrand(data: unknown): { brand: BrandFile; errors: [] } | { brand: null; errors: string[] } {
  const result = brandSchema.safeParse(data, {
    error: (issue) => {
      if (issue.code === 'unrecognized_keys') return `Remove ${issue.keys.map((key) => `"${key}"`).join(', ')}. The toolbox does not use it, and it may be private.`
      if (issue.code === 'invalid_type') return issue.input === undefined ? 'This is missing.' : `This should be ${kinds[issue.expected] ?? issue.expected}.`
    },
  })
  if (result.success) return { brand: result.data, errors: [] }
  return { brand: null, errors: result.error.issues.map((issue) => `${issue.path.join('.') || 'brand.json'}: ${issue.message}`) }
}

/** Every font file for the weights 400, 600 and 700. A weight without files uses the nearest one. */
export function fontList({ font, fontFiles }: Pick<BrandFile, 'font' | 'fontFiles'>) {
  const have = weights.filter((w) => fontFiles[w])
  return weights.flatMap((weight) => {
    const nearest = have.toSorted((a, b) => Math.abs(a - weight) - Math.abs(b - weight))[0]
    // The image export needs its own name for each file of a weight. It looks for a letter in the first one first.
    return fontFiles[nearest]!.map((file, i) => ({ weight, file, name: i ? `${font} ${i + 1}` : font }))
  })
}
