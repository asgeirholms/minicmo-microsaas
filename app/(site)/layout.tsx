import { DraftsProvider } from '@/components/drafts'
import { requirePerson } from '@/lib/session'
import './brands.css'

// It does not protect the pages in it: every page checks sign-in itself.
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  await requirePerson()
  return <DraftsProvider>{children}</DraftsProvider>
}
