'use client'

import { Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { PublicPageShell } from '@/components/public/PublicPageShell'
import { CheckList, Container } from '@/components/marketing/MarketingBlocks'
import { QuoteRequestForm } from '@/components/marketing/QuoteRequestForm'
import type { GuestQuoteService } from '@/lib/api/public-quote-api'

const SERVICES = ['air', 'sea', 'road', 'express', 'unsure']

function QuoteForm() {
  const params = useSearchParams()
  const service = params.get('service') || ''
  return (
    <QuoteRequestForm
      defaultService={(SERVICES.includes(service) ? service : 'unsure') as GuestQuoteService}
      defaultFrom={(params.get('from') || '').slice(0, 120)}
      defaultTo={(params.get('to') || '').slice(0, 120)}
    />
  )
}

export default function QuotePage() {
  return (
    <PublicPageShell kicker="Free quote" title="Request a freight quote" heroContent={<p className="max-w-2xl text-lg leading-relaxed text-[#3A4654]">Air, sea, road or express, door to door, between almost any two countries. No account needed.</p>}>
      <section className="py-12 sm:py-16">
        <Container className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          <Suspense fallback={null}>
            <QuoteForm />
          </Suspense>
          <aside className="space-y-6">
            <div className="rounded-3xl bg-[#F3F5FF] p-6">
              <h2 className="text-lg font-bold text-[#14202E]">What happens next</h2>
              <div className="mt-4">
                <CheckList items={['You get an email confirming your request and reference', 'Our freight team prices it with our carriers and partners', 'We email your quote with charges and transit time', 'Accept it and we take it from collection to delivery']} />
              </div>
            </div>
            <div className="rounded-3xl border border-[#E6E8EE] p-6">
              <h2 className="text-lg font-bold text-[#14202E]">Sending a parcel?</h2>
              <p className="mt-2 text-sm text-[#3A4654]">For parcels and documents you can see a price straight away.</p>
              <Link href="/#quote" className="mt-4 inline-flex h-11 items-center rounded-full bg-[#4043FF] px-5 text-sm font-bold text-white hover:bg-[#3134E0]">Check parcel rates</Link>
            </div>
          </aside>
        </Container>
      </section>
    </PublicPageShell>
  )
}
