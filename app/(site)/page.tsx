import { redirect } from 'next/navigation'
import { requirePerson, startBrand } from '@/lib/session'

export default async function Start() {
  const person = await requirePerson()
  redirect(`/${await startBrand(person)}`)
}
