'use client'
import { useState, type ReactNode } from 'react'
import { useDraft } from '@/components/drafts'
import { WaitButton } from '@/components/wait-button'
import { postDesigns } from '@/designs/posts'
import { checkLetters, type Brand, type Field, type PhotoPlace, type PostDesign } from '@/lib/design'
import { forBrand } from '@/lib/for-brand'
import { shrinkPhoto } from '@/lib/photo-client'
import { sampleValues } from '@/lib/samples'
import { sizes, type SizeId } from '@/lib/sizes'
import { SignInLink, signedOut } from '@/components/signed-out'
import { fileName } from './file-name'
import { Preview, Thumbnail } from './preview'

type Photo = { src: string; fileName: string; naturalWidth: number; naturalHeight: number }
type Spot = Pick<PhotoPlace, 'x' | 'y' | 'zoom'>
type Message = { ok: boolean; text: string; signIn?: boolean }

const middle: Spot = { x: 0.5, y: 0.5, zoom: 1 }
const samples = Object.fromEntries(postDesigns.map((design) => [design.id, sampleValues(design)]))
const uses: Record<SizeId, string> = {
  square: 'for Instagram and Facebook feeds',
  portrait: 'for Instagram and Facebook feeds',
  story: 'for stories, Reels and TikTok',
  wide: 'for link images on Facebook and LinkedIn',
}
const inputId = (field: Field) => `field-${field.id}`
const photoFields = (design: PostDesign) => design.fields.filter((field) => field.type === 'photo')
// All photos of one post travel in one request, so they share the room.
const maxPhotoBytes = 3_000_000 / Math.max(1, ...postDesigns.map((design) => photoFields(design).length))

export function Editor({ brand }: { brand: Brand }) {
  const [designId, setDesignId] = useDraft('social-post/design', postDesigns[0].id)
  const [wantedSize, setWantedSize] = useDraft<SizeId>('social-post/size', 'square')
  const [filledIn, setFilledIn] = useDraft<Record<string, Record<string, string>>>('social-post/values', {}) // only what the person changed
  const [photos, setPhotos] = useDraft<Record<string, Photo>>('social-post/photos', {})
  const [spots, setSpots] = useDraft<Record<string, Spot>>('social-post/spots', {})
  const [waiting, setWaiting] = useState(false)
  const [message, setMessage] = useState<Message | null>(null)
  const [asked, setAsked] = useState('') // the design that was not ready when the person pressed Download

  const designs = forBrand(postDesigns, brand.id)
  const design = designs.find(({ id }) => id === designId) ?? designs[0]
  const size = design.sizes.includes(wantedSize) ? wantedSize : design.sizes[0]
  const spotKey = (field: string) => `${design.id}/${size}/${field}`
  const spotOf = (field: string) => spots[spotKey(field)] ?? middle

  const values = { ...samples[design.id], ...filledIn[design.id] }
  const places: Record<string, PhotoPlace> = {}
  for (const field of design.fields) {
    if (field.type === 'text') values[field.id] = checkLetters(values[field.id], brand).text
    const photo = field.type === 'photo' && photos[field.id]
    if (!photo) continue
    values[field.id] = photo.src
    places[field.id] = { naturalWidth: photo.naturalWidth, naturalHeight: photo.naturalHeight, ...spotOf(field.id) }
  }
  const placed = photoFields(design).filter((field) => places[field.id])
  // Made-up texts and photos must never end up in a real post. A text is the person's own once they type in it, also when they empty it.
  const isExample = ({ id, type }: Field) => (type === 'photo' ? !photos[id] : type === 'text' && filledIn[design.id]?.[id] === undefined)
  const examples = design.fields.filter(isExample)
  const notReady = asked === design.id && examples.length > 0

  const fill = (field: string, value: string) => setFilledIn((now) => ({ ...now, [design.id]: { ...now[design.id], [field]: value } }))
  const move = (field: string, change: Partial<Spot>) => setSpots((now) => ({ ...now, [spotKey(field)]: { ...(now[spotKey(field)] ?? middle), ...change } }))

  function setPhoto(field: string, photo: Photo) {
    setPhotos((now) => ({ ...now, [field]: photo }))
    setSpots((now) => Object.fromEntries(Object.entries(now).filter(([key]) => !key.endsWith(`/${field}`))))
    setMessage(null)
  }

  async function download() {
    setMessage(null)
    if (examples.length) {
      setAsked(design.id)
      return document.getElementById(inputId(examples[0]))?.focus()
    }
    setWaiting(true)
    try {
      setMessage(await makePicture({ brand: brand.id, design: design.id, size, values, places }, fileName(brand.name, design.id, size)))
    } catch {
      setMessage({ ok: false, text: 'Could not reach the site. Check your internet connection and try again.' })
    }
    setWaiting(false)
  }

  return (
    <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-rows-[auto_1fr]">
      <div className="flex min-w-0 flex-col gap-6">
        <Choices label="Design">
          {designs.map((option) => (
            <Choice key={option.id} on={option === design} pick={() => setDesignId(option.id)} className="w-[calc(50%-4px)] max-w-44 flex-col p-3">
              <span className="flex h-24 items-center"><Thumbnail box={96} design={option} size={option.sizes[0]} brand={brand} values={samples[option.id]} /></span>
              {option.name}
            </Choice>
          ))}
        </Choices>
        <Choices label="Size">
          {design.sizes.map((option) => <Choice key={option} on={option === size} pick={() => setWantedSize(option)}>{sizes[option].name}</Choice>)}
        </Choices>
        {design.fields.map((field) => {
          const key = `${design.id}/${field.id}`
          if (field.type === 'photo') return <PhotoInput key={key} field={field} wrong={notReady && isExample(field)} photo={photos[field.id]} onPhoto={(photo) => setPhoto(field.id, photo)} />
          const value = filledIn[design.id]?.[field.id] ?? samples[design.id][field.id]
          if (field.type === 'text') return <TextInput key={key} brand={brand} field={field} value={value} example={isExample(field)} wrong={notReady && isExample(field)} onText={(text) => fill(field.id, text)} />
          return (
            <Choices key={key} label={field.label}>
              {field.options.map((option) => <Choice key={option} on={option === value} pick={() => fill(field.id, option)}>{option}</Choice>)}
            </Choices>
          )
        })}
      </div>

      <div className="panel flex min-w-0 flex-col items-center gap-5 max-sm:p-4 lg:row-span-2 lg:self-start">
        <Preview design={design} size={size} brand={brand} values={values} places={placed.length ? places : undefined} onMove={move} />
        <p className="text-center text-[0.9375rem] text-muted">{sizes[size].width} x {sizes[size].height} pixels, {uses[size]}</p>
        {placed.map((field) => {
          const spot = spotOf(field.id)
          return (
            <fieldset key={field.id} className="w-full max-w-[600px]">
              <legend className="font-semibold">{placed.length > 1 ? `Move "${field.label}"` : 'Move the photo'}</legend>
              <p className="text-[0.9375rem] text-muted">Drag it in the picture, or use the sliders. Zoom in to get more room. Each size keeps its own position.</p>
              <Slider label="Zoom" min={1} max={4} value={spot.zoom} onValue={(zoom) => move(field.id, { zoom })} />
              <Slider label="Left and right" min={0} max={1} value={spot.x} onValue={(x) => move(field.id, { x })} />
              <Slider label="Up and down" min={0} max={1} value={spot.y} onValue={(y) => move(field.id, { y })} />
              <button type="button" className="btn-quiet mt-2" onClick={() => move(field.id, middle)}>Put it back in the middle</button>
            </fieldset>
          )
        })}
      </div>

      <div className="flex min-w-0 flex-col items-start gap-3">
        <WaitButton type="button" className="btn max-sm:w-full" waiting={waiting} onClick={download}>Download PNG</WaitButton>
        <p role="status" className="text-muted empty:hidden">{waiting ? 'Making your picture' : message?.ok && message.text}</p>
        {notReady && <p role="alert" className="font-semibold text-danger">Not ready yet: {examples.map(({ label }) => `"${label}"`).join(', ')}. What you see there is only an example.</p>}
        {message && !message.ok && (
          <p role="alert" className="font-semibold text-danger">
            {message.text} {message.signIn && <SignInLink />}
          </p>
        )}
      </div>
    </div>
  )
}

async function makePicture(post: object, name: string): Promise<Message> {
  const answer = await fetch('/api/posts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(post) })
  if (answer.status === 401) return { ok: false, signIn: true, text: signedOut }
  if (answer.status === 413) return { ok: false, text: 'The photo is too large to send. Choose a smaller one.' }
  if (!answer.ok) {
    const { error } = await answer.json().catch(() => ({ error: 'Something went wrong. Try again in a moment.' }))
    return { ok: false, text: error }
  }
  const address = URL.createObjectURL(await answer.blob())
  const link = document.createElement('a')
  link.href = address
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(address), 60_000)
  return { ok: true, text: `Downloaded ${name}` }
}

function Choices({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-wrap gap-2">
      <legend className="mb-2 text-[0.9375rem] font-semibold">{label}</legend>
      {children}
    </fieldset>
  )
}

function Choice({ on, pick, className = '', children }: { on: boolean; pick: () => void; className?: string; children: ReactNode }) {
  return <button type="button" aria-pressed={on} onClick={pick} className={`btn-quiet aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-on-primary ${className}`}>{children}</button>
}

function Slider({ label, onValue, ...range }: { label: string; min: number; max: number; value: number; onValue: (value: number) => void }) {
  return (
    <label className="mt-1 flex flex-wrap items-center gap-x-4 text-[0.9375rem] font-semibold">
      <span className="w-28">{label}</span>
      <input type="range" step={0.01} {...range} onChange={(event) => onValue(event.target.valueAsNumber)} className="h-11 min-w-40 flex-1 accent-strong" />
    </label>
  )
}

type TextInputProps = { brand: Brand; field: Extract<Field, { type: 'text' }>; value: string; example: boolean; wrong: boolean; onText: (text: string) => void }

function TextInput({ brand, field, value, example, wrong, onText }: TextInputProps) {
  const id = inputId(field)
  const { missing } = checkLetters(value, brand)
  const Input = field.maxLength > 80 ? 'textarea' : 'input'
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[0.9375rem] font-semibold">{field.label}</label>
      <Input
        id={id}
        className="input"
        rows={Input === 'textarea' ? 4 : undefined}
        maxLength={field.maxLength}
        value={value}
        aria-invalid={wrong || undefined}
        aria-describedby={`${id}-example ${id}-count`}
        onFocus={(event) => example && event.target.select()}
        onChange={(event) => onText(event.target.value)}
      />
      {example && <p id={`${id}-example`} className={`text-[0.9375rem] ${wrong ? 'font-semibold text-danger' : 'text-muted'}`}>This is only an example. Write your own text, or leave it empty.</p>}
      <p id={`${id}-count`} className="text-sm text-muted">{value.length} of {field.maxLength} letters</p>
      <p role="status" className="text-[0.9375rem] font-semibold text-danger empty:hidden">
        {missing.length > 0 && `The company font does not have ${missing.join(' ')} so the picture leaves ${missing.length > 1 ? 'them' : 'it'} out.`}
      </p>
    </div>
  )
}

function PhotoInput({ field, photo, wrong, onPhoto }: { field: Field; photo?: Photo; wrong: boolean; onPhoto: (photo: Photo) => void }) {
  const [opening, setOpening] = useState(false)
  const [error, setError] = useState('')
  const id = inputId(field)
  const { label } = field

  async function open(file: File) {
    setOpening(true)
    setError('')
    try {
      const picture = new Image()
      picture.src = await shrinkPhoto(file, 2000, maxPhotoBytes)
      await picture.decode()
      onPhoto({ src: picture.src, fileName: file.name, naturalWidth: picture.naturalWidth, naturalHeight: picture.naturalHeight })
    } catch (problem) {
      setError((problem as Error).message)
    }
    setOpening(false)
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <p className="text-[0.9375rem] font-semibold">{label}</p>
      <label className="btn-quiet relative cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-strong">
        {photo ? 'Change photo' : 'Choose a photo'}
        <input
          id={id}
          type="file"
          accept="image/*"
          aria-invalid={wrong || undefined}
          aria-describedby={`${id}-example`}
          aria-label={`${photo ? 'Change photo' : 'Choose a photo'}: ${label}`}
          className="sr-only"
          disabled={opening}
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = '' // so the same file can be chosen again
            if (file) open(file)
          }}
        />
      </label>
      <p id={`${id}-example`} role="status" className={`max-w-full text-[0.9375rem] break-words ${wrong ? 'font-semibold text-danger' : 'text-muted'}`}>{opening ? 'Opening your photo' : photo ? photo.fileName : 'The photo you see is only an example. Choose your own.'}</p>
      {error && <p role="alert" className="font-semibold text-danger">{error}</p>}
    </div>
  )
}
