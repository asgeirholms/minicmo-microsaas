import type { Metadata } from 'next'
import { Switches } from '@/components/switches'
import { listPeople } from '@/lib/access'
import { companyDomain } from '@/lib/env'
import { requireAdmin } from '@/lib/session'
import { getSettings } from '@/lib/settings'
import { setDomainSignIn } from './actions'
import { InviteForm } from './invite-form'
import { RemoveButton } from './remove-button'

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
  const th = 'bg-tint px-4 py-3 text-left text-[0.9375rem] font-semibold'
  const td = 'border-t border-line px-4 py-3.5 text-left'
  return (
    <>
      <div className="flex flex-col gap-2.5">
        <h1>Staff</h1>
        <p className="lead">People here can sign in with an emailed link. Remove someone and they lose access straight away.</p>
      </div>
      <InviteForm />
      <div className="overflow-x-auto rounded-[14px] border border-line" tabIndex={0} role="region" aria-label="People with access">
        <table className="w-full min-w-[820px] border-collapse">
          <thead><tr>{['Name', 'Email', 'Role', 'Last signed in', 'Access'].map((name) => <th key={name} scope="col" className={th}>{name}</th>)}</tr></thead>
          <tbody>
            {people.map((person) => (
              <tr key={person.id}>
                <th scope="row" className={`${td} font-semibold`}>{person.name || <span className="font-normal text-muted">No name yet</span>}</th>
                <td className={`${td} break-all`}>{person.email}</td>
                <td className={td}>{person.role === 'admin' ? 'Admin' : 'Staff'}</td>
                <td className={td}>{when(person.lastSignInAt)}</td>
                <td className={td}>{person.id === me.id ? 'You' : <RemoveButton id={person.id} who={person.name || person.email} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {domain && <Switches save={setDomainSignIn} items={[{ id: 'domain', on: domainSignIn, label: `Let anyone with a @${domain} email sign in`, about: 'New colleagues get in without an invite, as Staff. People you removed stay out.' }]} />}
    </>
  )
}
