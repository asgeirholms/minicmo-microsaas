'use client'

export default function ErrorPage() {
  return (
    <main className="mx-auto flex max-w-[640px] flex-col items-start gap-5 px-6 py-16">
      <h1>This did not work</h1>
      <p className="lead">Check your internet connection, then load the page again. If it keeps happening, tell your admin.</p>
      {/* A full page load, not a <Link>: it also recovers when the page itself is broken. */}
      <button type="button" className="btn" onClick={() => location.reload()}>Load the page again</button>
    </main>
  )
}
