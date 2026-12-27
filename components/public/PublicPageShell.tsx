import type { ReactNode } from 'react'
import { TopContactBar } from '@/components/landing/TopContactBar'
import { LandingHeader } from '@/components/landing/LandingHeader'
import { Footer } from '@/components/footer'
import { HideInApp } from '@/components/shared/HideInApp'

interface PublicPageShellProps {
  children: ReactNode
  /** Small red label above the page title, e.g. "LEGAL". */
  kicker?: string
  title?: string
  /** Extra content inside the hero band, under the title (search boxes etc.). */
  heroContent?: ReactNode
  heroAlign?: 'left' | 'center'
}

/**
 * Layout for public website pages (tracking, help, terms, privacy): the same
 * contact bar, header and footer as the homepage, a light hero band with the
 * page title, and the floating WhatsApp button.
 */
export function PublicPageShell({ children, kicker, title, heroContent, heroAlign = 'left' }: PublicPageShellProps) {
  const centered = heroAlign === 'center'

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#14202E]">
      <HideInApp>
        <div className="sticky top-0 z-50">
          <TopContactBar />
          <LandingHeader />
        </div>
      </HideInApp>

      <main className="flex-1">
        {(title || heroContent) && (
          <section className="bg-[#F3F5FF]">
            <div className={`mx-auto max-w-[1200px] px-5 py-12 sm:px-8 sm:py-14 lg:px-10 lg:py-16 ${centered ? 'text-center' : ''}`}>
              {kicker && (
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#E5332A] sm:text-sm">{kicker}</p>
              )}
              {title && (
                <h1 className={`text-3xl font-extrabold tracking-tight text-[#14202E] sm:text-4xl lg:text-5xl ${kicker ? 'mt-3' : ''}`}>
                  {title}
                </h1>
              )}
              {heroContent && <div className={`mt-6 sm:mt-8 ${centered ? 'mx-auto max-w-2xl' : ''}`}>{heroContent}</div>}
            </div>
          </section>
        )}
        {children}
      </main>

      <HideInApp><Footer /></HideInApp>

      <a
        href="https://wa.me/2349060007571"
        aria-label="Chat with Alcott on WhatsApp"
        className="fixed bottom-5 right-5 z-40 inline-flex h-14 items-center gap-2 rounded-full bg-[#25D366] px-4 text-white shadow-xl transition-transform hover:scale-105 sm:bottom-7 sm:right-7 sm:px-5"
      >
        <svg width="24" height="24" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
          <path d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3Zm0 23.6a10.6 10.6 0 0 1-5.4-1.5l-.4-.2-3.9 1 1-3.8-.2-.4A10.6 10.6 0 1 1 16 26.6Zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.7 8.7 0 0 1-2.6-1.6 9.6 9.6 0 0 1-1.8-2.2c-.2-.3 0-.5.1-.7l.5-.6.3-.5a.6.6 0 0 0 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.6 3.6 0 0 0-1.1 2.7 6.3 6.3 0 0 0 1.3 3.3 14.4 14.4 0 0 0 5.5 4.9c2.1.8 2.5.7 3 .6a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.6-.3Z" />
        </svg>
        <span className="hidden text-sm font-bold sm:inline">Chat with us</span>
      </a>
    </div>
  )
}
