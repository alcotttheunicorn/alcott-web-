'use client'

import { useEffect } from 'react'
import Link from 'next/link'

// Shown instead of a blank "Application error" page when something on a page breaks.
export default function ErrorScreen({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-5 py-16">
      <div className="w-full max-w-md rounded-[24px] border border-[#E6E8EE] bg-white p-7 text-center shadow-sm">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDECEA] text-xl font-bold text-[#E5332A]" aria-hidden="true">!</span>
        <h1 className="mt-4 text-xl font-extrabold text-[#14202E]">Something went wrong on this page</h1>
        <p className="mt-2 text-[15px] text-[#5B6675]">Please try again. If it keeps happening, message us and we&apos;ll sort it out.</p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button type="button" onClick={() => reset()} className="h-11 rounded-full bg-[#3D47F2] px-6 text-sm font-bold text-white hover:bg-[#2A33D6]">
            Try again
          </button>
          <Link href="/" className="flex h-11 items-center justify-center rounded-full border border-[#3D47F2] px-6 text-sm font-bold text-[#3D47F2] hover:bg-[#F3F5FF]">
            Go to homepage
          </Link>
        </div>
        <details className="mt-6 text-left text-xs text-[#8A94A3]">
          <summary className="cursor-pointer">Technical details</summary>
          <p className="mt-2 break-words font-mono" data-error-message>{error?.message || 'Unknown error'}</p>
          {error?.digest && <p className="mt-1 font-mono">Ref: {error.digest}</p>}
        </details>
      </div>
    </main>
  )
}
