import type { Brand } from '@/lib/design'

export function SignInFrame({ brand, children }: { brand: Brand; children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-wrap">
      <section className="flex min-w-0 flex-[1_1_420px] flex-col justify-center px-6 py-14">
        <div className="mx-auto flex w-full max-w-[400px] flex-col gap-6">
          <div className="flex items-center gap-2.5 text-lg font-bold">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={brand.logo} alt={brand.logoHasName ? brand.name : ''} className="h-[30px] w-auto" />
            {!brand.logoHasName && brand.name}
          </div>
          {children}
        </div>
      </section>
      <div className="min-h-80 min-w-0 flex-[1_1_420px] bg-soft bg-[url(/sample/photo.jpg)] bg-cover bg-center" />
    </main>
  )
}
