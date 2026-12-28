'use client'

import Link from 'next/link'
import { useState } from 'react'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { requestGuestQuote, type GuestQuoteService } from '@/lib/api/public-quote-api'
import { trackLead } from '@/lib/analytics/metaPixel'
import { whatsappLink } from '@/lib/site/content'

const SERVICES: { value: GuestQuoteService; label: string }[] = [
  { value: 'air', label: 'Air freight' },
  { value: 'sea', label: 'Sea freight' },
  { value: 'road', label: 'Road freight' },
  { value: 'express', label: 'Express / courier' },
  { value: 'unsure', label: 'Not sure, advise me' },
]

const input = 'h-12 w-full rounded-xl border border-[#D6D9E4] bg-white px-4 text-base text-[#14202E] outline-none focus:border-[#4043FF] focus:ring-2 focus:ring-[#4043FF]/20'
const label = 'text-sm font-semibold text-[#14202E]'

export interface QuoteRequestFormProps {
  defaultService?: GuestQuoteService
  defaultFrom?: string
  defaultTo?: string
}

function messageOf(error: unknown) {
  const e = error as { response?: { status?: number; data?: { message?: string } } }
  if (e?.response?.status === 429) return 'Too many requests from this connection. Please try again later or message us on WhatsApp.'
  return e?.response?.data?.message || 'We could not send your request. Please try again, or message us on WhatsApp.'
}

/** Freight quote request for visitors who aren't signed in. Goes straight to the Alcott freight team. */
export function QuoteRequestForm({ defaultService = 'unsure', defaultFrom = '', defaultTo = '' }: QuoteRequestFormProps) {
  const [service, setService] = useState<GuestQuoteService>(defaultService)
  const [loadType, setLoadType] = useState('LCL')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [reference, setReference] = useState<string | null | undefined>(undefined)

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const f = new FormData(event.currentTarget)
    const get = (k: string) => String(f.get(k) ?? '').trim()
    const n = (k: string) => (get(k) ? Number(get(k)) : undefined)
    setError('')
    setSending(true)
    try {
      const result = await requestGuestQuote({
        service,
        name: get('name'),
        company: get('company') || undefined,
        email: get('email'),
        phone: get('phone'),
        origin_address: get('origin'),
        destination_address: get('destination'),
        description: get('description'),
        gross_weight: Number(get('weight')),
        pieces: n('pieces'),
        length: n('length'),
        width: n('width'),
        height: n('height'),
        load_type: service === 'sea' ? loadType : undefined,
        containers: service === 'sea' && (loadType === '20ft' || loadType === '40ft') ? n('containers') : undefined,
        ready_date: get('ready_date') || undefined,
        include_customs: f.get('customs') === 'on',
        website: get('website'),
      })
      trackLead({ content_name: 'freight_quote_request', content_category: service })
      setReference(result?.reference ?? null)
    } catch (err) {
      setError(messageOf(err))
    } finally {
      setSending(false)
    }
  }

  if (reference !== undefined) {
    return (
      <div className="rounded-3xl border border-[#E6E8EE] bg-white p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-[#16A34A]" aria-hidden="true" />
        <h3 className="mt-4 text-2xl font-extrabold text-[#14202E]">Request received</h3>
        {reference && <p className="mt-2 text-[#3A4654]">Your reference is <b className="text-[#14202E]">{reference}</b>.</p>}
        <p className="mx-auto mt-2 max-w-md text-[#3A4654]">Our freight team will email your quote. We have sent you a confirmation.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a href={whatsappLink(`Hello Alcott, I just requested a quote${reference ? ` (${reference})` : ''}.`)} className="inline-flex h-11 items-center rounded-full bg-[#25D366] px-5 text-sm font-bold text-white">Follow up on WhatsApp</a>
          <Link href="/guides" className="inline-flex h-11 items-center rounded-full border border-[#D6D9E4] px-5 text-sm font-bold text-[#14202E] hover:border-[#4043FF]">Read our shipping guides</Link>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5 rounded-3xl border border-[#E6E8EE] bg-white p-6 sm:p-8">
      {/* Honeypot for bots: hidden from people and screen readers */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

      <fieldset>
        <legend className={label}>Service</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {SERVICES.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => setService(s.value)}
              aria-pressed={service === s.value}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${service === s.value ? 'border-[#4043FF] bg-[#4043FF] text-white' : 'border-[#D6D9E4] text-[#14202E] hover:border-[#4043FF]'}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className={label}>From (city, country)</span><input name="origin" required defaultValue={defaultFrom} placeholder="e.g. Milan, Italy" className={`${input} mt-1.5`} /></label>
        <label className="block"><span className={label}>To (city, country)</span><input name="destination" required defaultValue={defaultTo} placeholder="e.g. Ikeja, Lagos, Nigeria" className={`${input} mt-1.5`} /></label>
      </div>

      <label className="block">
        <span className={label}>What are you shipping?</span>
        <textarea name="description" required rows={3} placeholder="e.g. 3 cartons of surgical instruments, or a 2-tonne generator" className="mt-1.5 w-full rounded-xl border border-[#D6D9E4] bg-white px-4 py-3 text-base text-[#14202E] outline-none focus:border-[#4043FF] focus:ring-2 focus:ring-[#4043FF]/20" />
      </label>

      {service === 'sea' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={label}>Load type</span>
            <select value={loadType} onChange={(e) => setLoadType(e.target.value)} className={`${input} mt-1.5`}>
              <option value="LCL">Shared container (LCL)</option>
              <option value="20ft">20ft container</option>
              <option value="40ft">40ft container</option>
              <option value="RoRo">Vehicle (RoRo)</option>
            </select>
          </label>
          {(loadType === '20ft' || loadType === '40ft') && (
            <label className="block"><span className={label}>Number of containers</span><input name="containers" type="number" min={1} defaultValue={1} className={`${input} mt-1.5`} /></label>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className={label}>Total weight (kg)</span><input name="weight" type="number" min={0.1} step="any" required placeholder="e.g. 120" className={`${input} mt-1.5`} /></label>
        <label className="block"><span className={label}>Number of pieces</span><input name="pieces" type="number" min={1} defaultValue={1} className={`${input} mt-1.5`} /></label>
      </div>

      <div>
        <span className={label}>Size of each piece in cm (optional)</span>
        <div className="mt-1.5 grid grid-cols-3 gap-3">
          <input name="length" type="number" min={1} step="any" placeholder="Length" aria-label="Length in cm" className={input} />
          <input name="width" type="number" min={1} step="any" placeholder="Width" aria-label="Width in cm" className={input} />
          <input name="height" type="number" min={1} step="any" placeholder="Height" aria-label="Height in cm" className={input} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className={label}>Ready to ship from (optional)</span><input name="ready_date" type="date" className={`${input} mt-1.5`} /></label>
        <label className="mt-7 flex items-center gap-3 text-sm text-[#14202E]"><input name="customs" type="checkbox" defaultChecked className="h-5 w-5 accent-[#4043FF]" /> Include customs clearance</label>
      </div>

      <div className="border-t border-[#EEF0F5] pt-5">
        <p className="mb-3 text-sm font-bold text-[#14202E]">Your details</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className={label}>Full name</span><input name="name" required autoComplete="name" className={`${input} mt-1.5`} /></label>
          <label className="block"><span className={label}>Company (optional)</span><input name="company" autoComplete="organization" className={`${input} mt-1.5`} /></label>
          <label className="block"><span className={label}>Email</span><input name="email" type="email" required autoComplete="email" className={`${input} mt-1.5`} /></label>
          <label className="block"><span className={label}>Phone / WhatsApp</span><input name="phone" type="tel" required autoComplete="tel" placeholder="+234…" className={`${input} mt-1.5`} /></label>
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl bg-[#FDECEA] px-4 py-3 text-sm text-[#B42318]">{error}</p>}

      <button type="submit" disabled={sending} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#4043FF] px-6 text-base font-bold text-white transition-colors hover:bg-[#3134E0] disabled:opacity-60">
        {sending && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />} {sending ? 'Sending…' : 'Request my quote'}
      </button>
      <p className="text-center text-xs text-[#5B6675]">
        We use your details only to prepare and send your quote. See our <Link href="/policies" className="underline">privacy policy</Link>.
      </p>
    </form>
  )
}
