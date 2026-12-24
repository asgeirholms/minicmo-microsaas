import type { Metadata } from 'next'
import { Switches } from '@/components/switches'
import { listPeople } from '@/lib/access'
import { companyDomain } from '@/lib/env'
import { requireAdmin } from '@/lib/session'
import { getSettings } from '@/lib/settings'
import { setDomainSignIn } from './actions'
import { InviteForm } from './invite-form'
import { People } from './people'

export const metadata: Metadata = { title: 'Staff' }

function when(date: Date | null) {
  if (!date) return 'Invited, not signed in yet'
  const day = (d: Date) => d.toISOString().slice(0, 10)
  if (day(date) === day(new Date())) return 'Today'
  if (day(date) === day(new Date(Date.now() - 86_400_000))) return 'Yesterday'
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' })
}

export default async function Staff() {
  const me = await requireAdmin()
  const [people, { domainSignIn }] = await Promise.all([listPeople(), getSettings()])
  const domain = companyDomain()
  return (
    <>
      <div className="flex flex-col gap-2.5">
        <h1>Staff</h1>
        <p className="lead">People here can sign in with an emailed link. Remove someone and they lose access straight away.</p>
      </div>
      <InviteForm />
      <People
        people={people.map((person) => ({
          id: person.id,
          name: person.name,
          email: person.email,
          role: person.role === 'admin' ? 'Admin' : 'Staff',
          lastSignIn: when(person.lastSignInAt),
          isMe: person.id === me.id,
        }))}
      />
      {domain && <Switches save={setDomainSignIn} items={[{ id: 'domain', on: domainSignIn, label: `Let anyone with a @${domain} email sign in`, about: 'New colleagues get in without an invite, as Staff. People you removed stay out, but also close their mailbox.' }]} />}
    </>
  )
}
