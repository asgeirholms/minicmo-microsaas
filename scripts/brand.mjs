// Checks every brands/<name>/brand.json and makes the files that follow from them:
//   brands/<name>/font-metrics.json  how wide each letter is, so text is measured the same way on the server and in every browser
//   app/brand.css                    the font for every page, when there is one brand
//   app/(site)/brands.css            the fonts for the pages behind sign-in, when there are more
// Run it after every change in the brands folder: pnpm brand
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as opentype from 'opentype.js'
import { checkBrand, fontList } from '../lib/brand-schema.ts'
import { contrast } from '../lib/colors.ts'

const parse = opentype.parse ?? opentype.default.parse
const letters = {
  Icelandic: 'áéíóúýþæöðÁÉÍÓÚÝÞÆÖÐ',
  'Danish, Norwegian or Swedish': 'æøåäöÆØÅÄÖ',
  German: 'äöüßÄÖÜ',
  French: 'àâçéèêëîïôùûœÀÇÉÈÊ',
  'Spanish or Portuguese': 'áéíóúñãõç¿¡ÁÉÍÓÚÑ',
  Polish: 'ąćęłńóśźżĄĆĘŁŃÓŚŹŻ',
  'Czech or Slovak': 'áčďéěíňóřšťúůýžČŘŠŽ',
  'money and quote': '$€£“”‘’',
}
const english = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,!?:;\'"-&%()/'

/** The widths of all letters in a font file, by letter number. Throws a plain message when the file cannot be used. */
function readFont(bytes) {
  const start = bytes.toString('latin1', 0, 4)
  if (start === 'wOF2') throw new Error('This is a WOFF2 file, also if its name says something else. Use TTF, OTF or WOFF.')
  let font
  try {
    font = parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
  } catch {
    throw new Error('This is not a font file that works here. Use TTF, OTF or WOFF.')
  }
  if (font.tables.fvar) throw new Error('This is a variable font: one file with all weights. Use one file per weight. Downloads from Google Fonts often have them in a folder named "static".')
  const widths = {}
  // From 1: glyph 0 is the empty box that shows for a missing letter, and some fonts point real letters at it.
  for (let i = 1; i < font.glyphs.length; i++) {
    const glyph = font.glyphs.get(i)
    for (const code of glyph.unicodes ?? []) widths[code] = Math.round((glyph.advanceWidth / font.unitsPerEm) * 1000)
  }
  return widths
}

/** [65, 66, 67, 97] becomes "U+41-43, U+61". */
function unicodeRange(codes) {
  const ranges = []
  for (const code of codes) {
    const last = ranges.at(-1)
    if (last && code === last[1] + 1) last[1] = code
    else ranges.push([code, code])
  }
  return ranges.map(([from, to]) => `U+${from.toString(16)}${to > from ? `-${to.toString(16)}` : ''}`).join(', ')
}

function checkLogo(name, at, bytes) {
  const errors = []
  const warnings = []
  if (name === 'logo.png') {
    if (bytes.toString('latin1', 1, 4) !== 'PNG') errors.push(`logo: ${at} is not a PNG picture. Export it again as PNG.`)
  } else {
    const svg = bytes.toString('utf8')
    if (!/<svg[\s>]/.test(svg)) errors.push(`logo: ${at} is not an SVG picture. Export it again as SVG.`)
    else if (!/<svg[^>]*\sviewBox=/.test(svg)) errors.push(`logo: ${at} has no viewBox, so its shape is unknown. Export it again as SVG.`)
    if (/<text[\s>]/.test(svg)) warnings.push('The logo has live text, which can show in the wrong font. Turn the text into shapes and export it again.')
  }
  if (bytes.length > 200_000) warnings.push(`The logo is ${Math.round(bytes.length / 1000)} KB and is part of every page. Make it smaller than 200 KB.`)
  return { errors, warnings }
}

function checkColors({ colors, colorNames }) {
  // The designs use the most readable text colour, so one that works on each background is enough.
  const pairs = [['primary', ['ink', 'paper']], ['accent', ['ink', 'paper']], ['soft', ['ink', 'paper']], ['paper', ['ink']]]
  return pairs
    .map(([back, texts]) => ({ back, texts, value: Math.max(...texts.map((text) => contrast(colors[text], colors[back]))) }))
    .filter(({ value }) => value < 4.5)
    .map(({ back, texts, value }) => `${texts.map((text) => `${colorNames[text]} (${text})`).join(' and ')} text on ${colorNames[back]} (${back}) is hard to read: ${(Math.floor(value * 10) / 10).toFixed(1)}, and text needs 4.5.`)
}

/** Everything that follows from one brand's folder. Changes no files. */
export function makeBrand(root, id) {
  const at = `brands/${id}`
  const folder = path.join(root, 'brands', id)
  let data
  try {
    data = JSON.parse(readFileSync(path.join(folder, 'brand.json'), 'utf8'))
  } catch (error) {
    return { errors: [error.code === 'ENOENT' ? `${at}/brand.json is missing.` : `${at}/brand.json has a typing mistake, often a missing or extra comma. ${error.message}`], warnings: [] }
  }
  const { brand, errors } = checkBrand(data)
  if (!brand) return { errors, warnings: [] }

  // Compared letter by letter: a Mac or Windows computer ignores capitals in file names, but the live site does not.
  const read = (label, file) => {
    const { dir, base } = path.parse(path.join(folder, file))
    if (existsSync(dir) && readdirSync(dir).includes(base)) return readFileSync(path.join(dir, base))
    errors.push(`${label}: ${at}/${file} is missing. Check the name, also small and capital letters.`)
  }
  const warnings = checkColors(brand)
  const logo = read('logo', brand.logo)
  if (logo) {
    const found = checkLogo(brand.logo, `${at}/${brand.logo}`, logo)
    errors.push(...found.errors)
    warnings.push(...found.warnings)
  }

  const open = path.join(root, 'public')
  if (brand.signInPhoto && !(existsSync(open) && readdirSync(open).includes(brand.signInPhoto))) errors.push(`signInPhoto: public/${brand.signInPhoto} is missing. Check the name, also small and capital letters.`)

  const fonts = new Map()
  for (const file of new Set(Object.values(brand.fontFiles).flat())) {
    const bytes = read('fontFiles', file)
    if (!bytes) continue
    try {
      fonts.set(file, readFont(bytes))
    } catch (error) {
      errors.push(`fontFiles: ${at}/${file}: ${error.message}`)
    }
  }
  if (errors.length) return { errors, warnings }

  const metrics = {}
  const css = []
  for (const { weight, file } of fontList(brand)) {
    const known = (metrics[weight] ??= {})
    const added = Object.entries(fonts.get(file)).filter(([code]) => !(code in known))
    // Only letters the files before it do not have, so the pages pick the same file as the image export.
    const range = Object.keys(known).length ? ` unicode-range: ${unicodeRange(added.map(([code]) => Number(code)))};` : ''
    if (added.length) css.push(`@font-face { font-family: "${brand.font}"; font-weight: ${weight}; font-display: swap; src: url("../${at}/${file}");${range} }`)
    Object.assign(known, Object.fromEntries(added))
  }

  // A letter that only some weights have would be drawn in another font, so the toolbox treats it as missing.
  for (const known of Object.values(metrics)) for (const code of Object.keys(known)) if (Object.values(metrics).some((other) => !(code in other))) delete known[code]

  const missing = (text) => [...new Set(text.normalize('NFC'))].filter((letter) => !(letter.codePointAt(0) in metrics[400]))
  if (missing(english).length) errors.push(`fontFiles: the font has no ${missing(english).join(' ')}. Add the file with the basic letters, often named "latin".`)
  else if (missing(brand.name).length) errors.push(`name: the font has no ${missing(brand.name).join(' ')}, so it cannot write the company name. Add a font file that has it, or change the name.`)
  for (const [name, text] of Object.entries(letters)) if (missing(text).length) warnings.push(`The font has no ${missing(text).join(' ')} (${name}). They will show in another font. Add a font file that has them, often named "latin-ext".`)
  return { brand, errors, warnings, css, metrics: JSON.stringify(metrics) }
}

/** All brands together, and the files to write. Changes no files. */
export function makeBrands(root) {
  const ids = readdirSync(path.join(root, 'brands'), { withFileTypes: true }).filter((f) => f.isDirectory()).map((f) => f.name).sort()
  const [errors, warnings, names] = [[], [], []]
  /** @type {Record<string, string>} */
  const files = {}
  const css = []
  const fonts = new Map()
  if (!ids.length) errors.push('Add a brand: a folder in brands/ with a brand.json.')
  for (const id of ids) {
    const made = makeBrand(root, id)
    const own = (text) => (ids.length > 1 ? `${id}: ${text}` : text)
    errors.push(...made.errors.map(own))
    warnings.push(...made.warnings.map(own))
    if (made.errors.length) continue
    names.push(made.brand.name)
    files[`brands/${id}/font-metrics.json`] = made.metrics
    // The browser knows a font only by its name, so one name must mean the same files in every brand.
    // Capitals make no difference to it.
    const name = made.brand.font.toLowerCase()
    const same = fonts.get(name)
    if (!same) css.push(...made.css)
    else if (same.metrics !== made.metrics) errors.push(own(`font: ${same.id} also uses "${made.brand.font}", but with other files. Use the same font files in both.`))
    fonts.set(name, same ?? { id, metrics: made.metrics })
  }
  // The sign-in page is open to everyone, so with several brands it may not list their fonts.
  const sheet = (lines) => `${['/* Made by "pnpm brand" from the brands folder. Do not edit. */', ...lines].join('\n')}\n`
  const one = ids.length === 1
  files['app/brand.css'] = sheet(one ? css : [])
  files['app/(site)/brands.css'] = sheet(one ? [] : css.map((line) => line.replace('url("../', 'url("../../')))
  return { names, errors, warnings, files }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
  const { names, errors, warnings, files } = makeBrands(root)
  for (const warning of warnings) console.warn(`Check: ${warning}`)
  if (errors.length) {
    for (const error of errors) console.error(`Fix: ${error}`)
    process.exitCode = 1
  } else {
    for (const [file, text] of Object.entries(files)) writeFileSync(path.join(root, file), text)
    console.log(`Ready: ${names.join(', ')}. Restart pnpm dev if it is running.`)
  }
}
