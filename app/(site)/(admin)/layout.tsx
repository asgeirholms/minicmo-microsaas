import { Frame } from '@/components/frame'
import { requireBrand, requirePerson, startBrand } from '@/lib/session'

// These pages are about the whole site. They are shown in the brand the person used last.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const person = await requirePerson()
  return <Frame {...await requireBrand(await startBrand(person))}>{children}</Frame>
}
