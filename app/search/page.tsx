'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { PublicPageShell } from '@/components/public/PublicPageShell'
import { useShipmentByTrackingId } from '@/hooks/use-shipments'
import type { ShipmentData } from '@/lib/api/types'

export const dynamic = 'force-dynamic'

const RECENT_SEARCHES_KEY = 'alcott.recentTrackingSearches'
const MAX_RECENT_SEARCHES = 7

interface TrackingEvent {
  id?: string
  event_name?: string
  event?: string
  status?: string
  location?: string
  created_at?: string
  timestamp?: string
}

function trackingEvents(shipment: ShipmentData): TrackingEvent[] {
  const record = shipment as ShipmentData & Record<string, unknown>
  const rawEvents = record.event_logs ?? record.events ?? record.shipment_events
  if (!Array.isArray(rawEvents)) return []
  return rawEvents
    .filter((event): event is TrackingEvent => Boolean(event) && typeof event === 'object')
    .sort((left, right) => {
      const leftTime = new Date(left.created_at ?? left.timestamp ?? 0).getTime()
      const rightTime = new Date(right.created_at ?? right.timestamp ?? 0).getTime()
      return rightTime - leftTime
    })
}

function formatDate(value?: string | null) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
  })
}

function formatDeliveryDate(value?: string | null) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
}

function readableStatus(status?: string) {
  return (status || 'IN TRANSIT').replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function statusColor(status?: string) {
  switch ((status || '').toUpperCase()) {
    case 'DELIVERED': return 'bg-[#E6F4EC] text-[#1E6B3C]'
    case 'CANCELLED':
    case 'FAILED': return 'bg-[#FDECEA] text-[#B42318]'
    case 'UNPAID':
    case 'PENDING': return 'bg-[#FFF1E6] text-[#B4470C]'
    default: return 'bg-[#EEF0FF] text-[#3D47F2]'
  }
}

/** Rough share of the journey completed, for the progress bar. */
function progressFor(status?: string, eventCount = 0) {
  const value = (status || '').toUpperCase()
  if (value === 'DELIVERED') return 100
  if (value === 'CANCELLED' || value === 'FAILED') return 0
  if (/OUT_FOR_DELIVERY|OUT FOR DELIVERY/.test(value)) return 88
  if (/CUSTOMS|CLEAR|ARRIVED/.test(value)) return 70
  if (/TRANSIT|DEPART|SHIPPED/.test(value)) return 50
  if (/PICK/.test(value)) return 25
  if (value === 'UNPAID' || value === 'PENDING') return 8
  return Math.min(60, 15 + eventCount * 10)
}

function loadRecentSearches(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveRecentSearch(query: string) {
  if (typeof window === 'undefined') return
  const existing = loadRecentSearches().filter((s) => s.toLowerCase() !== query.toLowerCase())
  const updated = [query, ...existing].slice(0, MAX_RECENT_SEARCHES)
  window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated))
  return updated
}

function SearchContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [searchQuery, setSearchQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [searchResults, setSearchResults] = useState<ShipmentData[]>([])
  const [searchError, setSearchError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [recentSearches, setRecentSearches] = useState<string[]>([])

  const {
    data: searchData,
    isLoading,
    error: queryError,
  } = useShipmentByTrackingId(submittedQuery)

  useEffect(() => {
    setRecentSearches(loadRecentSearches())
  }, [])

  useEffect(() => {
    const query = searchParams.get('tracking-id') || searchParams.get('q')
    if (query) {
      setSearchQuery(query)
      performSearch(query)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  useEffect(() => {
    if (!submittedQuery) return
    if (queryError) {
      const status = (queryError as { response?: { status?: number } })?.response?.status
      setSearchResults([])
      setSearchError(
        status === 404
          ? 'No shipment found for that tracking number.'
          : status === 401
            ? 'Public tracking is not available for this shipment yet.'
            : 'Something went wrong while searching. Please try again.'
      )
      return
    }
    if (searchData) {
      setSearchResults([searchData])
      setSearchError('')
      setRecentSearches(saveRecentSearch(submittedQuery) ?? recentSearches)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submittedQuery, searchData, queryError, refreshKey])

  const performSearch = (query: string) => {
    const trackingId = query.trim()
    if (!trackingId) return
    setSearchError('')
    setSearchResults([])
    setSubmittedQuery(trackingId)
    setRefreshKey((k) => k + 1)
  }

  const handleClearRecent = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(RECENT_SEARCHES_KEY)
    }
    setRecentSearches([])
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      performSearch(searchQuery)
      router.push(`/search?tracking-id=${encodeURIComponent(searchQuery.trim())}&submit=1`)
    }
  }

  const handleRecentSearchClick = (search: string) => {
    setSearchQuery(search)
    performSearch(search)
    router.push(`/search?tracking-id=${encodeURIComponent(search)}&submit=1`)
  }

  const errorStatus = (queryError as { response?: { status?: number } } | null)?.response?.status

  const searchForm = (
    <div>
      <form
        onSubmit={handleSearchSubmit}
        className="flex h-16 w-full max-w-[720px] items-center gap-2 rounded-full border border-[#DDE0EA] bg-white p-2 pl-5 shadow-sm"
      >
        <svg className="h-5 w-5 shrink-0 text-[#8A94A6]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <label htmlFor="tracking-search" className="sr-only">Tracking number</label>
        <input
          id="tracking-search"
          type="text"
          placeholder="Enter your tracking number"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="min-w-0 flex-1 bg-transparent text-base text-[#14202E] outline-none placeholder:text-[#8A94A6] sm:text-lg"
          autoFocus
        />
        <button
          type="submit"
          disabled={!searchQuery.trim() || isLoading}
          className="h-12 shrink-0 rounded-full bg-[#3D47F2] px-6 text-sm font-bold text-white transition-colors hover:bg-[#2A33D6] disabled:cursor-not-allowed disabled:opacity-60 sm:px-8 sm:text-base"
        >
          {isLoading ? 'Searching…' : 'Track'}
        </button>
      </form>
      {recentSearches.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold text-[#5B6675]">Recent:</span>
          {recentSearches.map((search) => (
            <button
              key={search}
              type="button"
              onClick={() => handleRecentSearchClick(search)}
              className="rounded-full border border-[#DDE0EA] bg-white px-3 py-1.5 font-semibold text-[#14202E] hover:border-[#3D47F2] hover:text-[#3D47F2]"
            >
              {search}
            </button>
          ))}
          <button type="button" onClick={handleClearRecent} className="px-2 py-1.5 font-semibold text-[#3D47F2] hover:underline">
            Clear
          </button>
        </div>
      )}
    </div>
  )

  return (
    <PublicPageShell title="Track a shipment" heroContent={searchForm}>
      <section className="bg-white">
        <div className="mx-auto max-w-[1200px] px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
          {submittedQuery ? (
            <div aria-live="polite">
              {isLoading ? (
                <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]" aria-busy="true">
                  <div className="h-64 animate-pulse rounded-[20px] bg-[#F3F5FF]" />
                  <div className="h-96 animate-pulse rounded-[20px] bg-[#F3F5FF]" />
                </div>
              ) : searchResults.length > 0 ? (
                searchResults.map((result) => (
                  <TrackingResult key={result.id || result.tracking_id || submittedQuery} shipment={result} />
                ))
              ) : (
                <div className="mx-auto max-w-2xl rounded-[20px] border border-[#E6E8EE] bg-white px-6 py-12 text-center">
                  <h2 className="text-xl font-bold text-[#14202E]">{searchError || 'No shipment found'}</h2>
                  <p className="mt-2 text-[15px] text-[#5B6675]">
                    {errorStatus === 401
                      ? 'Sign in to see this shipment, or contact Alcott support with your tracking number.'
                      : 'Check the tracking number and try again. Tracking numbers can contain letters or digits.'}
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <a href="https://wa.me/2349060007571" className="inline-flex h-11 items-center rounded-full bg-[#3D47F2] px-6 text-sm font-bold text-white hover:bg-[#2A33D6]">Ask on WhatsApp</a>
                    <a href="mailto:info@alcott.com.ng" className="inline-flex h-11 items-center rounded-full border border-[#3D47F2] px-6 text-sm font-bold text-[#3D47F2] hover:bg-[#F3F5FF]">Email support</a>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-3">
              {[
                ['Where is my tracking number?', 'It is on your booking confirmation, your receipt and the label on the parcel.'],
                ['How often does tracking update?', 'Every time your parcel is scanned at pick-up, a hub, a port or customs, and out for delivery.'],
                ['Need help with a shipment?', 'Chat with us on WhatsApp or call +234 906 000 7571 with your tracking number.'],
              ].map(([heading, text]) => (
                <div key={heading} className="rounded-[20px] border border-[#E6E8EE] bg-white p-6">
                  <h2 className="text-lg font-bold text-[#14202E]">{heading}</h2>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#5B6675]">{text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </PublicPageShell>
  )
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#3D47F2]"></div>
      </div>
    }>
      <SearchContent />
    </Suspense>
  )
}

function TrackingResult({ shipment }: { shipment: ShipmentData }) {
  const [copied, setCopied] = useState(false)
  const events = trackingEvents(shipment)
  const estimate = formatDeliveryDate(shipment.estimated_delivery_date)
  const pickupEvent = events.slice().reverse().find((event) =>
    /picked up|pickup|collected/i.test(event.event_name ?? event.event ?? '') && event.location,
  )
  const origin = shipment.sender_city || pickupEvent?.location || shipment.sender_address
  const destination = shipment.receiver_city || shipment.receiver_address
  const progress = progressFor(shipment.status, events.length)
  const delivered = (shipment.status || '').toUpperCase() === 'DELIVERED'
  const trackingId = shipment.tracking_id || ''

  const shareLink = async () => {
    const url = `${window.location.origin}/search?tracking-id=${encodeURIComponent(trackingId)}`
    try {
      if (navigator.share) {
        await navigator.share({ title: `Alcott shipment ${trackingId}`, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      /* user cancelled the share sheet */
    }
  }

  const whatsappHref = `https://wa.me/2349060007571?text=${encodeURIComponent(`Hello Alcott, please send me updates on shipment ${trackingId}.`)}`

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.15fr_1fr]">
      <div className="space-y-6">
        <article className="rounded-[20px] border border-[#E6E8EE] bg-white p-6 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm text-[#5B6675]">Tracking number</p>
              <h2 className="mt-1 break-all text-2xl font-extrabold tracking-tight text-[#14202E] sm:text-3xl">{trackingId || 'Tracking update'}</h2>
            </div>
            <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${statusColor(shipment.status)}`}>{readableStatus(shipment.status)}</span>
          </div>

          <dl className="mt-6 grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs text-[#5B6675]">From</dt>
              <dd className="mt-1 font-bold text-[#14202E]">{origin || 'Not shown'}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#5B6675]">To</dt>
              <dd className="mt-1 font-bold text-[#14202E]">{destination || 'Not shown'}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#5B6675]">{delivered ? 'Delivered' : 'Arrives'}</dt>
              <dd className="mt-1 font-bold text-[#14202E]">{estimate || (delivered ? 'Yes' : 'To be confirmed')}</dd>
            </div>
          </dl>

          <div className="mt-6 h-2 overflow-hidden rounded-full bg-[#EEF0F5]" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Delivery progress">
            <div className={`h-full rounded-full ${delivered ? 'bg-[#1E7A43]' : 'bg-[#3D47F2]'}`} style={{ width: `${progress}%` }} />
          </div>
        </article>

        <article className="rounded-[20px] border border-[#E6E8EE] bg-white p-6 sm:p-7">
          <h3 className="text-lg font-bold text-[#14202E]">Shipment details</h3>
          <dl className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs text-[#5B6675]">Package</dt>
              <dd className="mt-1 text-sm font-semibold text-[#14202E]">{shipment.package_category ? readableStatus(shipment.package_category) : 'Shipment'}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#5B6675]">Weight</dt>
              <dd className="mt-1 text-sm font-semibold text-[#14202E]">{shipment.package_weight ? `${shipment.package_weight} kg` : '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#5B6675]">Booked</dt>
              <dd className="mt-1 text-sm font-semibold text-[#14202E]">{formatDate(shipment.created_at) || '—'}</dd>
            </div>
          </dl>
        </article>
      </div>

      <article className="rounded-[20px] border border-[#E6E8EE] bg-white p-6 sm:p-7">
        <h3 className="text-xl font-bold text-[#14202E]">Journey</h3>
        {events.length ? (
          <ol className="mt-5">
            {events.map((event, index) => (
              <li key={event.id || `${event.created_at}-${index}`} className="relative flex gap-4 pb-6 last:pb-0">
                {index < events.length - 1 && <span className="absolute left-[9px] top-6 h-[calc(100%-12px)] w-px bg-[#DDE0EA]" aria-hidden="true" />}
                <span
                  className={`relative mt-0.5 h-5 w-5 shrink-0 rounded-full border-2 ${index === 0 ? 'border-[#3D47F2] bg-[#3D47F2] ring-4 ring-[#EEF0FF]' : 'border-[#3D47F2] bg-[#AEB3FA]'}`}
                  aria-hidden="true"
                />
                <div className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-4 gap-y-1">
                  <div className="min-w-0">
                    <p className={`font-semibold ${index === 0 ? 'text-[#14202E]' : 'text-[#3A4654]'}`}>{event.event_name || event.event || readableStatus(event.status) || 'Shipment update'}</p>
                    {event.location && <p className="text-sm text-[#5B6675]">{event.location}</p>}
                  </div>
                  <p className="text-sm text-[#5B6675]">{formatDate(event.created_at || event.timestamp)}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-[15px] text-[#5B6675]">Scans will appear here as your parcel moves: pick-up, hubs, ports, customs and delivery.</p>
        )}

        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={shareLink}
            className="h-12 rounded-full border border-[#3D47F2] px-5 text-sm font-bold text-[#3D47F2] transition-colors hover:bg-[#F3F5FF]"
          >
            {copied ? 'Link copied' : 'Share link'}
          </button>
          <a
            href={whatsappHref}
            className="inline-flex h-12 items-center justify-center rounded-full bg-[#3D47F2] px-5 text-sm font-bold text-white transition-colors hover:bg-[#2A33D6]"
          >
            Get WhatsApp updates
          </a>
        </div>
        <p className="mt-4 text-xs text-[#5B6675]">Proof of delivery (photo and signature) shows once the parcel is delivered.</p>
      </article>
    </div>
  )
}
