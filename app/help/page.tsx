'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { PublicPageShell } from '@/components/public/PublicPageShell'

type Tone = 'ok' | 'limit' | 'no'

const TOPICS = [
  { id: 'what-can-i-ship', label: 'Prohibited and restricted items', icon: 'M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z' },
  { id: 'packing', label: 'How to pack', icon: 'm21 16-9 5-9-5V8l9-5 9 5v8ZM3.3 7 12 12l8.7-5M12 22V12' },
  { id: 'customs', label: 'Customs and duty explained', icon: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6ZM14 2v6h6M8 13h8M8 17h5' },
  { id: 'faq', label: 'Delivery times and quotes', icon: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 6v6l4 2' },
  { id: 'payments', label: 'Payments and refunds', icon: 'M2 7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7ZM2 10h20' },
  { id: 'claims', label: 'Insurance and claims', icon: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z' },
]

const ITEMS: { item: string; rule: string; tone: Tone }[] = [
  { item: 'Clothes, shoes, books', rule: 'Allowed', tone: 'ok' },
  { item: 'Phones and laptops', rule: 'Allowed, declare the battery', tone: 'ok' },
  { item: 'Lithium batteries (loose)', rule: 'Restricted, ask us first', tone: 'limit' },
  { item: 'Perfume and aerosols', rule: 'Restricted, ask us first', tone: 'limit' },
  { item: 'Food and herbs', rule: 'Depends on destination', tone: 'limit' },
  { item: 'Medicines', rule: 'Prescription or permit needed', tone: 'limit' },
  { item: 'Cash, gold, gemstones', rule: 'Not allowed', tone: 'no' },
  { item: 'Weapons and ammunition', rule: 'Not allowed', tone: 'no' },
  { item: 'Drugs and counterfeit goods', rule: 'Not allowed', tone: 'no' },
]

const TONE_CLASS: Record<Tone, string> = {
  ok: 'bg-[#E6F4EC] text-[#1E6B3C]',
  limit: 'bg-[#FFF1E6] text-[#B4470C]',
  no: 'bg-[#FDECEA] text-[#B42318]',
}

const GUIDES = [
  {
    id: 'packing',
    title: 'Packing tips',
    points: ['Use a strong double-wall box', 'Fill gaps so nothing moves', 'Wrap liquids in plastic and seal the lid', 'Remove old labels and barcodes'],
  },
  {
    id: 'customs',
    title: 'Customs and duty',
    points: [
      'Duty is set by customs from the item value, HS code and shipping cost',
      'We estimate duty and charges before you ship',
      'Commercial imports into Nigeria need Form M and PAAR',
      'Keep your invoice or receipt for every item',
    ],
  },
  {
    id: 'payments',
    title: 'Payments and refunds',
    points: [
      'Pay by card, bank transfer or your Alcott Wallet',
      'Cancel before pick-up for a full refund',
      'Refunds go to your Wallet at once, or to your card within 10 business days',
      'Duties and taxes are billed separately unless your quote includes them',
    ],
  },
  {
    id: 'claims',
    title: 'Claims',
    points: [
      'Report damage within 48 hours of delivery',
      'Report a lost parcel within 21 days of the expected date',
      'Keep the box and packaging, and take photos',
      'Insured items are covered under the insurance policy you bought',
    ],
  },
]

const FAQS = [
  {
    q: 'How do I get a quote for shipping?',
    a: 'Use the rate calculator on our homepage for parcels. For larger cargo, send us the origin, destination, weight, dimensions and what is inside, and we will quote you.',
  },
  {
    q: 'How long does shipping take?',
    a: 'It depends on the origin, the destination and whether it goes by air or sea. We give you an estimated time with every quote.',
  },
  {
    q: 'Where can I ship foodstuff to?',
    a: 'Tell us the destination country and the items. Rules differ by country, and we will confirm what can go before you ship.',
  },
  {
    q: 'What does cargo shipping cost?',
    a: 'Cost depends on weight, size, route and mode. Get an instant rate for parcels on our homepage, or request a quote for larger cargo.',
  },
  {
    q: 'How much is customs duty?',
    a: "Duty depends on the item's HS code and value. We estimate duty and charges before you ship, so there are no surprises.",
  },
  {
    q: 'How do I track my shipment?',
    a: 'Enter your tracking number on the Track page. You can also ask us on WhatsApp for updates at every step.',
  },
  {
    q: 'How do I use the web app?',
    a: 'Register with your email or phone number, then book, pay and track shipments from your dashboard.',
  },
  {
    q: 'Is my shipment insured?',
    a: 'Shipping charges do not include insurance of the full value. You can add cargo insurance when you book. Without it, our liability is limited as set out in our Terms of use.',
  },
]

function Icon({ d, className = 'h-5 w-5' }: { d: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

export default function HelpCenterPage() {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<string>(FAQS[0].q)

  const needle = query.trim().toLowerCase()
  const matchingFaqs = useMemo(
    () => (needle ? FAQS.filter((f) => `${f.q} ${f.a}`.toLowerCase().includes(needle)) : FAQS),
    [needle],
  )
  const matchingItems = useMemo(
    () => (needle ? ITEMS.filter((i) => `${i.item} ${i.rule}`.toLowerCase().includes(needle)) : []),
    [needle],
  )

  const searchBox = (
    <div className="text-left">
      <label htmlFor="help-search" className="sr-only">Search the help centre</label>
      <div className="flex h-16 items-center gap-3 rounded-full border border-[#DDE0EA] bg-white px-5 shadow-sm">
        <Icon d="m21 21-6-6m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z" className="h-5 w-5 shrink-0 text-[#8A94A6]" />
        <input
          id="help-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search, e.g. perfume, duty, refund"
          className="min-w-0 flex-1 bg-transparent text-base text-[#14202E] outline-none placeholder:text-[#8A94A6] sm:text-lg"
        />
      </div>
      {needle && (
        <div className="mt-3 rounded-2xl bg-white p-4 text-[15px] leading-relaxed shadow-sm" aria-live="polite">
          {matchingItems.length === 0 && matchingFaqs.length === 0 ? (
            <p className="text-[#3A4654]">
              No answer found. Ask us on{' '}
              <a href="https://wa.me/2349060007571" className="font-semibold text-[#3D47F2]">WhatsApp</a> or email{' '}
              <a href="mailto:info@alcott.com.ng" className="font-semibold text-[#3D47F2]">info@alcott.com.ng</a>.
            </p>
          ) : (
            <ul className="space-y-2">
              {matchingItems.map((i) => (
                <li key={i.item} className="flex flex-wrap items-center gap-2">
                  <b className="text-[#14202E]">{i.item}:</b>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${TONE_CLASS[i.tone]}`}>{i.rule}</span>
                </li>
              ))}
              {matchingFaqs.slice(0, 3).map((f) => (
                <li key={f.q}>
                  <a
                    href="#faq"
                    onClick={() => setOpen(f.q)}
                    className="font-semibold text-[#3D47F2] hover:underline"
                  >
                    {f.q}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )

  return (
    <PublicPageShell kicker="Help centre" title="How can we help?" heroContent={searchBox} heroAlign="center">
      <section className="bg-white">
        <div className="mx-auto max-w-[1200px] px-5 py-12 sm:px-8 lg:px-10 lg:py-16">
          <div id="guides" className="grid scroll-mt-40 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TOPICS.map((t) => (
              <a
                key={t.label}
                href={`#${t.id}`}
                className="flex items-center gap-4 rounded-[20px] border border-[#E6E8EE] bg-white p-5 font-bold text-[#14202E] transition-colors hover:border-[#3D47F2] hover:text-[#3D47F2]"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#3D47F2]">
                  <Icon d={t.icon} />
                </span>
                {t.label}
              </a>
            ))}
          </div>

          <div className="mt-14 grid items-start gap-10 lg:grid-cols-2">
            <div id="what-can-i-ship" className="scroll-mt-40">
              <h2 className="text-2xl font-extrabold text-[#14202E] sm:text-3xl">What can I ship?</h2>
              <div className="mt-5 overflow-hidden rounded-[20px] border border-[#E6E8EE]">
                <table className="w-full text-left text-[15px]">
                  <tbody>
                    {ITEMS.map((i) => (
                      <tr key={i.item} className="border-b border-[#EEF0F5] last:border-0">
                        <th scope="row" className="px-5 py-3.5 font-semibold text-[#14202E]">{i.item}</th>
                        <td className="px-5 py-3.5 text-right">
                          <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${TONE_CLASS[i.tone]}`}>{i.rule}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-sm text-[#5B6675]">
                Rules depend on the destination and the carrier. See section 11 of our{' '}
                <Link href="/terms" className="font-semibold text-[#3D47F2]">Terms of use</Link>, or ask us before you ship.
              </p>
            </div>

            <div id="faq" className="scroll-mt-40">
              <h2 className="text-2xl font-extrabold text-[#14202E] sm:text-3xl">Common questions</h2>
              <div className="mt-5 divide-y divide-[#EEF0F5] rounded-[20px] border border-[#E6E8EE]">
                {matchingFaqs.map((f) => {
                  const isOpen = open === f.q
                  return (
                    <div key={f.q}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpen(isOpen ? '' : f.q)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-[#14202E] hover:text-[#3D47F2]"
                      >
                        {f.q}
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#8A94A6] text-[#5B6675]" aria-hidden="true">
                          {isOpen ? '−' : '+'}
                        </span>
                      </button>
                      {isOpen && <p className="px-5 pb-5 text-[15px] leading-relaxed text-[#3A4654]">{f.a}</p>}
                    </div>
                  )
                })}
                {matchingFaqs.length === 0 && <p className="px-5 py-4 text-[15px] text-[#5B6675]">No questions match your search.</p>}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#F3F5FF]">
        <div className="mx-auto grid max-w-[1200px] gap-5 px-5 py-14 sm:grid-cols-2 sm:px-8 lg:grid-cols-4 lg:px-10 lg:py-16">
          {GUIDES.map((g) => (
            <div key={g.id} id={g.id} className="scroll-mt-40 rounded-[20px] border border-[#E6E8EE] bg-white p-6">
              <h3 className="text-lg font-bold text-[#14202E]">{g.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {g.points.map((p) => (
                  <li key={p} className="flex gap-2.5 text-[15px] leading-snug text-[#3A4654]">
                    <Icon d="M20 6 9 17l-5-5" className="mt-0.5 h-4 w-4 shrink-0 text-[#1E7A43]" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-[1200px] px-5 py-14 sm:px-8 lg:px-10 lg:py-16">
          <h2 className="text-2xl font-extrabold text-[#14202E] sm:text-3xl">Still need help?</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              { label: 'Chat on WhatsApp', detail: '+234 906 000 7571', href: 'https://wa.me/2349060007571' },
              { label: 'Call us', detail: '+234 906 000 7571', href: 'tel:+2349060007571' },
              { label: 'Email us', detail: 'info@alcott.com.ng', href: 'mailto:info@alcott.com.ng' },
            ].map((c) => (
              <a
                key={c.label}
                href={c.href}
                className="rounded-[20px] border border-[#E6E8EE] bg-white p-6 transition-colors hover:border-[#3D47F2]"
              >
                <p className="font-bold text-[#14202E]">{c.label}</p>
                <p className="mt-1 text-[15px] text-[#3D47F2]">{c.detail}</p>
              </a>
            ))}
          </div>
          <p className="mt-6 text-sm text-[#5B6675]">
            Visit us at Suite 13, Departure Hall, Mobolaji Johnson Train Station, Alagomeji, Yaba, Lagos.
          </p>
        </div>
      </section>
    </PublicPageShell>
  )
}
