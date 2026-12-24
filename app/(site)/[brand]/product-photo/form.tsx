'use client'
import { useRouter } from 'next/navigation'
import { useDraft } from '@/components/drafts'
import { SignInLink, signedOut } from '@/components/signed-out'
import { WaitButton } from '@/components/wait-button'
import { shrinkPhoto } from '@/lib/photo-client'
import { moods, shapes, type Scene } from '@/lib/scene'
import { Result, type Photos } from './result'

type Props = { left: string; problem: string | null; scenes: Omit<Scene, 'prompt'>[] }

export function ProductPhotoForm({ left, problem, scenes }: Props) {
  const router = useRouter()
  const [photos, setPhotos] = useDraft<Photos | null>('product-photo/photos', null)
  const [file, setFile] = useDraft<File | null>('product-photo/file', null)
  const [scene, setScene] = useDraft('product-photo/scene', scenes[0]?.id ?? '')
  const [mood, setMood] = useDraft('product-photo/mood', Object.keys(moods)[0])
  const [shape, setShape] = useDraft('product-photo/shape', Object.keys(shapes)[0])
  const [mark, setMark] = useDraft('product-photo/mark', true)
  const [waiting, setWaiting] = useDraft('product-photo/waiting', false)
  const [error, setError] = useDraft('product-photo/error', '')

  async function create(event: React.SubmitEvent) {
    event.preventDefault()
    if (!file) return setError('Choose a photo of your product first.')
    setError('')
    setWaiting(true)
    try {
      const before = await shrinkPhoto(file, 1600, 2_500_000) // well below the 4.5 MB that hosts such as Vercel accept
      const response = await fetch('/api/product-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photo: before, scene, mood, shape }),
      }).catch(() => {
        throw new Error('No connection. Check your internet and try again.')
      })
      if (response.status === 401) throw new Error(signedOut)
      router.refresh() // shows how many are left now
      if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error ?? 'Something went wrong. Try again.')
      const after = await createImageBitmap(await response.blob()).catch(() => {
        throw new Error('The new photo could not be opened. Try again.')
      })
      setPhotos({ before, after, scene })
    } catch (e) {
      setError((e as Error).message)
    }
    setWaiting(false)
  }

  return (
    <div className="flex flex-wrap items-start gap-8">
      <form onSubmit={create} noValidate className="flex min-w-0 flex-[1_1_300px] flex-col gap-5">
        <div className="flex flex-col items-start gap-2">
          <p className="text-[0.9375rem] font-semibold">Photo of your product</p>
          <label className="btn-quiet relative cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-strong">
            {file ? 'Change photo' : 'Choose a photo'}
            <input
              type="file"
              accept="image/*"
              aria-label={`${file ? 'Change photo' : 'Choose a photo'}: Photo of your product`}
              className="sr-only"
              onChange={(e) => {
                const chosen = e.target.files?.[0]
                e.target.value = '' // so the same file can be chosen again
                if (chosen) setFile(chosen)
              }}
            />
          </label>
          <p role="status" className="max-w-full text-[0.9375rem] break-words text-muted">{file ? file.name : 'No photo chosen yet.'}</p>
        </div>
        <fieldset className="grid grid-cols-2 gap-3">
          <legend className="mb-2 text-[0.9375rem] font-semibold">Scene</legend>
          {scenes.map((option) => (
            <label key={option.id} className="relative flex flex-col overflow-hidden rounded-xl border-2 border-line has-checked:border-primary has-checked:bg-tint has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-strong">
              <span className="h-16" style={{ background: option.preview }} />
              <span className="flex items-start gap-2 p-3 text-[0.9375rem] leading-snug">
                <input type="radio" name="scene" value={option.id} checked={option.id === scene} onChange={() => setScene(option.id)} className="mt-0.5 size-4 flex-none accent-strong outline-none" />
                <span className="min-w-0"><strong>{option.name}</strong><br /><span className="text-muted">{option.about}</span></span>
              </span>
            </label>
          ))}
        </fieldset>
        <div className="flex gap-3">
          <label className="field min-w-0 flex-1">Mood<select value={mood} onChange={(e) => setMood(e.target.value)} className="input">{Object.entries(moods).map(([id, { name }]) => <option key={id} value={id}>{name}</option>)}</select></label>
          <label className="field min-w-0 flex-1">Shape<select value={shape} onChange={(e) => setShape(e.target.value)} className="input">{Object.entries(shapes).map(([id, { name }]) => <option key={id} value={id}>{name}</option>)}</select></label>
        </div>
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="check mt-0" checked={mark} onChange={(e) => setMark(e.target.checked)} />Mark the photo as made with AI</label>
        {problem && <p className="panel p-4 font-semibold">{problem}</p>}
        <WaitButton className="btn" waiting={waiting} disabled={Boolean(problem)}>{waiting ? 'Creating' : 'Create the photo'}</WaitButton>
        <p role="alert" className="font-semibold text-danger empty:hidden">{error}{error === signedOut && <> <SignInLink /></>}</p>
        <p className="text-[0.9375rem] text-muted">{left}</p>
      </form>
      <div className="panel flex min-w-0 flex-[2_1_480px] flex-col gap-5 max-sm:p-4">
        <p role="status" className="font-semibold empty:hidden">{waiting ? 'Creating your photo. This can take a minute or two. Keep this page open.' : photos && !error ? 'Your photo is ready.' : ''}</p>
        {photos ? <Result photos={photos} mark={mark} /> : !waiting && <p className="text-muted">Your new photo shows up here.</p>}
      </div>
    </div>
  )
}
