import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import brandJson from '@/brand/brand.json'
import { fontList } from '@/brand/schema'
import { contrast, readableOn, tint } from '@/lib/colors'
import { makeBrand } from '../scripts/brand.mjs'

type Json = Record<string, unknown>
let root: string
const at = (file: string) => path.join(root, 'brand', file)
const change = (values: Json) => writeFileSync(at('brand.json'), JSON.stringify({ ...sample, ...values }))

// A small brand of our own, so these tests also pass after you change the real one.
const sample = {
  name: 'Test Bakery',
  website: 'bakery.example',
  logo: 'logo.svg',
  font: 'Test Font',
  fontFiles: { 700: brandJson.fontFiles[Object.keys(brandJson.fontFiles)[0] as keyof typeof brandJson.fontFiles] },
  colors: { primary: '#0E4A4F', accent: '#FF7A59', soft: '#F6C9A8', ink: '#14201F', paper: '#FFFFFF' },
  colorNames: { primary: 'Green', accent: 'Orange', soft: 'Peach', ink: 'Black', paper: 'White' },
  voice: { about: 'A bakery.', tone: [], do: [], avoid: [] },
  source: 'Test',
}

beforeEach(() => {
  root = mkdtempSync(path.join(os.tmpdir(), 'brand-test-'))
  cpSync('brand', path.join(root, 'brand'), { recursive: true })
  writeFileSync(at('logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>')
  change({})
})
afterEach(() => rmSync(root, { recursive: true }))

it('the files made from the brand are up to date (if not, run pnpm brand)', () => {
  const { errors, files } = makeBrand('.')
  expect(errors).toEqual([])
  for (const [file, text] of Object.entries(files!)) expect(readFileSync(file, 'utf8') === text, file).toBe(true)
})

describe('mistakes in the brand folder get a clear answer', () => {
  const errors = () => makeBrand(root).errors.join('\n')
  it('accepts a brand with one font weight', () => expect(errors()).toBe(''))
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
    expect(errors()).toContain('brand/fonts/none.woff is missing')
    expect(errors()).toContain('brand/logo.png is missing')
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

it('warns about colours that are hard to read together', () => {
  change({ colors: { ...sample.colors, accent: '#D54005' } }) // white is readable on it, so black does not have to be
  expect(makeBrand(root).warnings).toEqual([])
  change({ colors: { ...sample.colors, primary: '#808080', ink: '#333333' } })
  expect(makeBrand(root).warnings.join('\n')).toContain('Black (ink) and White (paper) text on Green (primary) is hard to read: 3.9')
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
