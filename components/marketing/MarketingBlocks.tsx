import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowRight, Check, ChevronRight, MessageCircle } from 'lucide-react'
import { whatsappLink, type Faq } from '@/lib/site/content'

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-10 ${className}`}>{children}</div>
}

export function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm text-[#5B6675]">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((item, i) => (
          <li key={item.path} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
            {i < items.length - 1 ? (
              <Link href={item.path} className="hover:text-[#4043FF]">{item.name}</Link>
            ) : (
              <span aria-current="page" className="text-[#14202E]">{item.name}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export function QuoteButtons({ message, light = false, quoteHref = '/quote' }: { message: string; light?: boolean; quoteHref?: string }) {
  return (
    <div className="flex flex-wrap gap-3">
      <Link
        href={quoteHref}
        className={`inline-flex h-12 items-center gap-2 rounded-full px-6 text-sm font-bold transition-colors ${light ? 'bg-white text-[#4043FF] hover:bg-[#EEF0FF]' : 'bg-[#4043FF] text-white hover:bg-[#3134E0]'}`}
      >
        Request a quote <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
      <Link
        href="/#quote"
        className={`inline-flex h-12 items-center gap-2 rounded-full border px-6 text-sm font-bold transition-colors ${light ? 'border-white/60 text-white hover:bg-white/10' : 'border-[#D6D9E4] text-[#14202E] hover:border-[#4043FF] hover:text-[#4043FF]'}`}
      >
        Check parcel rates
      </Link>
      <a
        href={whatsappLink(message)}
        className={`inline-flex h-12 items-center gap-2 rounded-full border px-6 text-sm font-bold transition-colors ${light ? 'border-white/60 text-white hover:bg-white/10' : 'border-[#D6D9E4] text-[#14202E] hover:border-[#4043FF] hover:text-[#4043FF]'}`}
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp us
      </a>
    </div>
  )
}

export function SectionHeading({ kicker, title, text }: { kicker?: string; title: string; text?: string }) {
  return (
    <div className="mb-8 max-w-2xl">
      {kicker && <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#E5332A] sm:text-sm">{kicker}</p>}
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#14202E] sm:text-3xl">{title}</h2>
      {text && <p className="mt-3 text-base leading-relaxed text-[#3A4654]">{text}</p>}
    </div>
  )
}

export function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-[#3A4654]">
          <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EEF0FF] text-[#4043FF]">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

export function Steps({ steps }: { steps: string[] }) {
  return (
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((step, i) => (
        <li key={step} className="rounded-2xl border border-[#E6E8EE] bg-white p-5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#4043FF] text-sm font-extrabold text-white">{i + 1}</span>
          <p className="mt-3 font-semibold text-[#14202E]">{step}</p>
        </li>
      ))}
    </ol>
  )
}

export function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="divide-y divide-[#E6E8EE] rounded-2xl border border-[#E6E8EE] bg-white">
      {faqs.map((faq) => (
        <details key={faq.q} className="group p-5 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-[#14202E]">
            {faq.q}
            <ChevronRight className="h-5 w-5 shrink-0 text-[#4043FF] transition-transform group-open:rotate-90" aria-hidden="true" />
          </summary>
          <p className="mt-3 leading-relaxed text-[#3A4654]">{faq.a}</p>
        </details>
      ))}
    </div>
  )
}

export function CtaBand({ title, text, message, quoteHref }: { title: string; text: string; message: string; quoteHref?: string }) {
  return (
    <section className="py-14 sm:py-20">
      <Container>
        <div className="rounded-3xl bg-[#4043FF] px-6 py-10 text-white sm:px-12 sm:py-14">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
          <p className="mt-3 max-w-2xl text-white/85">{text}</p>
          <div className="mt-7">
            <QuoteButtons message={message} light quoteHref={quoteHref} />
          </div>
        </div>
      </Container>
    </section>
  )
}

export function LinkCard({ href, title, text, badge }: { href: string; title: string; text: string; badge?: string }) {
  return (
    <Link
      href={href}
      className="group flex h-full flex-col rounded-2xl border border-[#E6E8EE] bg-white p-6 transition-all hover:-translate-y-0.5 hover:border-[#4043FF] hover:shadow-[0_18px_40px_rgba(30,40,140,.10)]"
    >
      {badge && <span className="mb-3 text-2xl" aria-hidden="true">{badge}</span>}
      <h3 className="text-lg font-bold text-[#14202E] group-hover:text-[#4043FF]">{title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-[#3A4654]">{text}</p>
      <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#4043FF]">
        Learn more <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </Link>
  )
}
