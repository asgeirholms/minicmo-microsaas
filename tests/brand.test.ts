import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { brandFiles } from '@/brands'
import { fontList, type BrandFile } from '@/lib/brand-schema'
import { contrast, readableOn, tint } from '@/lib/colors'
import { makeBrand, makeBrands } from '../scripts/brand.mjs'

const [realId, brandJson] = Object.entries(brandFiles)[0] as [string, BrandFile]
type Json = Record<string, unknown>
let root: string
const at = (file: string) => path.join(root, 'brands/test', file)
const change = (values: Json) => writeFileSync(at('brand.json'), JSON.stringify({ ...sample, ...values }))

// A small brand of our own, so these tests also pass after you change the real one.
const sample = {
  name: 'Test Bakery',
  website: 'bakery.example',
  logo: 'logo.svg',
  font: 'Test Font',
  fontFiles: { 700: Object.values(brandJson.fontFiles)[0] },
  colors: { primary: '#0E4A4F', accent: '#FF7A59', soft: '#F6C9A8', ink: '#14201F', paper: '#FFFFFF' },
  colorNames: { primary: 'Green', accent: 'Orange', soft: 'Peach', ink: 'Black', paper: 'White' },
  voice: { about: 'A bakery.', tone: [], do: [], avoid: [] },
  source: 'Test',
}

beforeEach(() => {
  root = mkdtempSync(path.join(os.tmpdir(), 'brand-test-'))
  cpSync(`brands/${realId}`, path.join(root, 'brands/test'), { recursive: true })
  writeFileSync(at('logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>')
  change({})
})
afterEach(() => rmSync(root, { recursive: true }))

it('the files made from the brands are up to date (if not, run pnpm brand)', () => {
  const { errors, files } = makeBrands('.')
  expect(errors).toEqual([])
  for (const [file, text] of Object.entries(files)) expect(readFileSync(file, 'utf8') === text, file).toBe(true)
})

describe('mistakes in the brand folder get a clear answer', () => {
  const errors = () => makeBrand(root, 'test').errors.join('\n')
  it('accepts a brand with one font weight', () => expect(errors()).toBe(''))
  it('a logo address that is not https', () => {
    change({ logoUrl: 'http://bakery.example/logo.png' })
    expect(errors()).toContain('logoUrl: Write a full address')
    change({ logoUrl: 'https://bakery.example/logo.svg?v=2' })
    expect(errors()).toContain('logoUrl: Use a PNG or JPG')
  })
  it('a photo for the sign-in page that is not in the public folder', () => {
    change({ signInPhoto: '../brands/test/secret.jpg' })
    expect(errors()).toContain('signInPhoto: Put the photo in the public folder')
    change({ signInPhoto: 'sign-in.jpg' })
    expect(errors()).toContain('signInPhoto: public/sign-in.jpg is missing')
    mkdirSync(path.join(root, 'public'))
    writeFileSync(path.join(root, 'public/sign-in.jpg'), '')
    expect(errors()).toBe('')
  })
  it('unknown keys', () => {
    change({ shareToken: 'abc' })
    expect(errors()).toContain('Remove "shareToken"')
    expect(errors()).not.toContain('abc')
  })
  it('missing keys', () => {
    change({ voice: undefined })
    expect(errors()).toBe('voice: This is missing.')
  })
  it('wrong kind of value', () => {
    change({ voice: { ...sample.voice, tone: 'Warm' } })
    expect(errors()).toBe('voice.tone: This should be a list in [ ].')
  })
  it('bad colours', () => {
    change({ colors: { ...sample.colors, accent: 'orange' } })
    expect(errors()).toContain('colors.accent: Write a colour as #')
  })
  it('typing mistakes', () => {
    writeFileSync(at('brand.json'), '{ "name": ')
    expect(errors()).toContain('typing mistake')
  })
  it('missing files', () => {
    change({ fontFiles: { 400: ['fonts/none.woff'] }, logo: 'logo.png' })
    rmSync(at('logo.png'), { force: true })
    expect(errors()).toContain('brands/test/fonts/none.woff is missing')
    expect(errors()).toContain('brands/test/logo.png is missing')
  })
  it('a name the font cannot write', () => {
    change({ name: 'Brekka ☕' })
    expect(errors()).toContain('name: the font has no ☕')
  })
  it('no font files', () => {
    change({ fontFiles: {} })
    expect(errors()).toContain('at least one weight')
  })
  it('files outside the brand folder', () => {
    change({ fontFiles: { 400: ['../secret.woff'] } })
    expect(errors()).toContain('Start from the brand folder')
  })
  it('WOFF2, also under another name', () => {
    change({ fontFiles: { 400: ['fonts/a.woff2'] } })
    expect(errors()).toContain('WOFF2 does not work')
    writeFileSync(at('fonts/a.woff'), 'wOF2 and more')
    change({ fontFiles: { 400: ['fonts/a.woff'] } })
    expect(errors()).toContain('This is a WOFF2 file')
  })
  it('a file that is not a font or picture', () => {
    writeFileSync(at('fonts/a.ttf'), 'hello')
    writeFileSync(at('logo.png'), 'hello')
    change({ fontFiles: { 400: ['fonts/a.ttf'] }, logo: 'logo.png' })
    expect(errors()).toContain('not a font file')
    expect(errors()).toContain('not a PNG')
  })
})

describe('more than one brand', () => {
  const second = (values: Json) => {
    cpSync(path.join(root, 'brands/test'), path.join(root, 'brands/other'), { recursive: true })
    writeFileSync(path.join(root, 'brands/other/brand.json'), JSON.stringify({ ...sample, name: 'Other', ...values }))
    return makeBrands(root)
  }
  it('gives each brand its own letter widths and both fonts to the pages', () => {
    const { errors, names, files } = second({ font: 'Other Font' })
    expect(errors).toEqual([])
    expect(names).toEqual(['Other', 'Test Bakery'])
    expect(Object.keys(files)).toEqual(['brands/other/font-metrics.json', 'brands/test/font-metrics.json', 'app/brand.css', 'app/(site)/brands.css'])
    for (const text of ['"Other Font"', '"Test Font"', '"../../brands/other/fonts/', '"../../brands/test/fonts/']) expect(files['app/(site)/brands.css']).toContain(text)
    expect(files['app/brand.css']).not.toContain('font-face') // the sign-in page loads this one
  })
  it('lets brands share a font', () => {
    const { errors, files } = second({})
    expect(errors).toEqual([])
    expect(files['app/(site)/brands.css']).toContain('brands/other/')
    expect(files['app/(site)/brands.css']).not.toContain('brands/test/')
  })
  it('refuses one font name with two kinds of files, and says which brand', () => {
    const weights = Object.values(brandJson.fontFiles)
    if (weights.length < 2) return
    expect(second({ fontFiles: { 700: weights.at(-1) } }).errors.join()).toContain('test: font: other also uses "Test Font"')
    expect(second({ font: 'test font', fontFiles: { 700: weights.at(-1) } }).errors.join()).toContain('test: font: other also uses')
  })
})

it('warns about colours that are hard to read together', () => {
  change({ colors: { ...sample.colors, accent: '#D54005' } }) // white is readable on it, so black does not have to be
  expect(makeBrand(root, 'test').warnings).toEqual([])
  change({ colors: { ...sample.colors, primary: '#808080', ink: '#333333' } })
  expect(makeBrand(root, 'test').warnings.join('\n')).toContain('Black (ink) and White (paper) text on Green (primary) is hard to read: 3.9')
})

it('uses the nearest weight when one is missing', () => {
  const list = (fontFiles: object) => fontList({ font: 'A', fontFiles }).map(({ weight, file, name }) => `${weight} ${file} ${name}`)
  expect(list({ 400: ['r.ttf'], 700: ['b.ttf', 'b2.ttf'] })).toEqual(['400 r.ttf A', '600 b.ttf A', '600 b2.ttf A 2', '700 b.ttf A', '700 b2.ttf A 2'])
  expect(list({ 400: ['r.ttf'] })).toEqual(['400 r.ttf A', '600 r.ttf A', '700 r.ttf A'])
})

it('site text stays readable with any main colour', () => {
  for (const primary of ['#FFE27A', '#FFFFFF', '#000000', '#767676', '#FF7A59', '#0E4A4F']) {
    const back = tint(primary, 0.11)
    expect(contrast(readableOn(back, [primary, '#14201F', '#000000']), back)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(readableOn(primary, ['#ffffff', '#14201F', '#000000']), primary)).toBeGreaterThanOrEqual(4.5)
  }
})
