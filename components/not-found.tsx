import Link from 'next/link'

export function NotFoundMessage() {
  return (
    <div className="flex flex-col items-start gap-5">
      <h1>This page is not here</h1>
      <p className="lead">The address may be wrong, the tool may be turned off, or only admins can open it.</p>
      <Link href="/" className="btn">Go to the tools</Link>
    </div>
  )
}
