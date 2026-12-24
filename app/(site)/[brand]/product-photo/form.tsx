'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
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
  const [mark, setMark] = useState(true)
  const [waiting, setWaiting] = useState(false)
  const [error, setError] = useState('')

  async function create(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const file = form.get('photo') as File
    if (!file.size) return setError('Choose a photo of your product first.')
    setError('')
    setWaiting(true)
    try {
      const before = await shrinkPhoto(file, 1600, 2_500_000) // well below the 4.5 MB that hosts such as Vercel accept
      const scene = String(form.get('scene'))
      const response = await fetch('/api/product-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photo: before, scene, mood: form.get('mood'), shape: form.get('shape') }),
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
        <label className="field">Photo of your product<input name="photo" type="file" accept="image/*" className="input file:mr-3 file:font-semibold" /></label>
        <fieldset className="grid grid-cols-2 gap-3">
          <legend className="mb-2 text-[0.9375rem] font-semibold">Scene</legend>
          {scenes.map((scene, i) => (
            <label key={scene.id} className="relative flex flex-col overflow-hidden rounded-xl border-2 border-line has-checked:border-primary has-checked:bg-tint has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-strong">
              <span className="h-16" style={{ background: scene.preview }} />
              <span className="flex items-start gap-2 p-3 text-[0.9375rem] leading-snug">
                <input type="radio" name="scene" value={scene.id} defaultChecked={i === 0} className="mt-0.5 size-4 flex-none accent-strong outline-none" />
                <span className="min-w-0"><strong>{scene.name}</strong><br /><span className="text-muted">{scene.about}</span></span>
              </span>
            </label>
          ))}
        </fieldset>
        <div className="flex gap-3">
          <label className="field min-w-0 flex-1">Mood<select name="mood" className="input">{Object.entries(moods).map(([id, { name }]) => <option key={id} value={id}>{name}</option>)}</select></label>
          <label className="field min-w-0 flex-1">Shape<select name="shape" className="input">{Object.entries(shapes).map(([id, { name }]) => <option key={id} value={id}>{name}</option>)}</select></label>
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
