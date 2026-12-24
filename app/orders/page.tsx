'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { UserAppLayout } from '@/components/layout/UserAppLayout'
import { useShipments } from '@/hooks/use-shipments'
import { useFreightQuotes } from '@/hooks/use-dashboard'
import { UnfinishedShipments } from '@/components/dashboard/UnfinishedShipments'
import { CARD, EmptyRow, PageHeader, StatusPill, Tabs, longDate, naira, quoteStatus, shipmentStatus, shortDate } from '@/components/dashboard/ui'
import type { ShipmentData } from '@/lib/api/types'

type Filter = 'all' | 'unpaid' | 'moving' | 'delivered' | 'freight'

const city = (value?: string | null) => (value || '').split(',')[0].trim() || '—'

function matches(s: ShipmentData, filter: Filter) {
  if (filter === 'all') return true
  if (filter === 'unpaid') return s.status === 'UNPAID'
  if (filter === 'moving') return s.status === 'SUBMITTED' || s.status === 'ON_PROCESS'
  if (filter === 'delivered') return s.status === 'DELIVERED'
  return false
}

function ShipmentPanel({ s }: { s: ShipmentData }) {
  const status = shipmentStatus(s.status)
  const pickupDate = s.pickup_date as string | undefined
  const rows: [string, string][] = [
    ['From', s.sender_address || '—'],
    ['To', s.receiver_address || '—'],
    ['Receiver', s.receiver_name || '—'],
    ['Package', `${s.package_category ? String(s.package_category).replace(/_/g, ' ').toLowerCase() : 'Parcel'} · ${s.package_weight ?? '—'} kg`],
    ['Price', naira(Number(s.price))],
  ]
  if (pickupDate) rows.push(['Pick-up', `${longDate(pickupDate)} · ${String(s.pickup_window || '').replace('-', '–')}`])
  if (s.insured) rows.push(['Insurance', `Insured${s.insurance_fee ? ` (${naira(Number(s.insurance_fee))})` : ''}`])
  rows.push(['Arrives', s.estimated_delivery_date ? longDate(s.estimated_delivery_date) : s.status === 'DELIVERED' ? 'Delivered' : 'To be confirmed'])

  return (
    <aside className={`${CARD} p-6 lg:sticky lg:top-24`} aria-label="Shipment summary">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-[#5B6675]">{s.tracking_id ? 'Tracking number' : 'Draft'}</p>
          <h2 className="text-xl font-extrabold text-[#14202E]">{s.tracking_id || `Booked ${shortDate(s.created_at)}`}</h2>
        </div>
        <StatusPill tone={status.tone}>{status.label}</StatusPill>
      </div>
      <dl className="mt-4 divide-y divide-[#EEF0F5]">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[90px_1fr] gap-3 py-2.5 text-sm">
            <dt className="text-[#5B6675]">{k}</dt>
            <dd className="font-semibold text-[#14202E]">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        {s.status === 'UNPAID' ? (
          <Link href={`/orders/${s.id}`} className="col-span-2 flex h-12 items-center justify-center rounded-full bg-[#3D47F2] font-bold text-white hover:bg-[#2A33D6]">Review and pay</Link>
        ) : (
          <>
            <Link href={`/search?tracking-id=${encodeURIComponent(s.tracking_id || '')}`} className="flex h-12 items-center justify-center rounded-full bg-[#3D47F2] text-sm font-bold text-white hover:bg-[#2A33D6]">Full tracking</Link>
            <Link href={`/orders/${s.id}`} className="flex h-12 items-center justify-center rounded-full border border-[#3D47F2] text-sm font-bold text-[#3D47F2] hover:bg-[#F3F5FF]">Order details</Link>
          </>
        )}
      </div>
      {s.status !== 'UNPAID' && s.status !== 'CANCELLED' && (
        <Link href={`/claims/new?shipment=${s.id}`} className="mt-4 inline-block text-sm font-semibold text-[#3D47F2] underline underline-offset-2">Report a problem with this shipment</Link>
      )}
    </aside>
  )
}

function ShipmentsContent() {
  const router = useRouter()
  const [filter, setFilter] = useState<Filter>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const { data = [], isLoading } = useShipments({ limit: 100 })
  const { data: quoteData } = useFreightQuotes()
  const shipments = data as ShipmentData[]
  const visible = useMemo(() => shipments.filter((s) => matches(s, filter)), [shipments, filter])
  const selected = visible.find((s) => s.id === selectedId) ?? visible[0]
  const quotes = quoteData?.data ?? []

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader
        title="Shipments"
        actions={
          <Tabs
            label="Filter shipments"
            value={filter}
            onChange={(f) => { setFilter(f); setSelectedId(null) }}
            options={[['all', 'All'], ['unpaid', 'Awaiting payment'], ['moving', 'On the way'], ['delivered', 'Delivered'], ['freight', 'Freight']]}
          />
        }
      />

      {filter !== 'freight' && <UnfinishedShipments />}

      {filter === 'freight' ? (
        <section className={`${CARD} overflow-hidden`}>
          {quotes.length === 0 ? (
            <EmptyRow>No freight quotes yet. <Link href="/freight-quotes?new=1" className="font-bold text-[#3D47F2]">Request one</Link>.</EmptyRow>
          ) : (
            <ul className="divide-y divide-[#EEF0F5]">
              {quotes.map((q) => {
                const s = quoteStatus(q.status)
                return (
                  <li key={q.id}>
                    <Link href={`/freight-quotes/${q.id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-[#F8F9FC]">
                      <span className="min-w-0">
                        <b className="block text-[#14202E]">{q.reference}</b>
                        <span className="block truncate text-sm text-[#5B6675]">{city(q.origin_address)} → {city(q.destination_address)} · {q.mode === 'AIR' ? 'Air' : 'Sea'} freight</span>
                      </span>
                      <StatusPill tone={s.tone}>{s.label}</StatusPill>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[1.35fr_1fr]">
          <section className={`${CARD} overflow-hidden`}>
            {isLoading ? (
              <EmptyRow>Loading…</EmptyRow>
            ) : visible.length === 0 ? (
              <EmptyRow>
                {filter === 'all' ? <>No shipments yet. <Link href="/shipment/new" className="font-bold text-[#3D47F2]">Send a parcel</Link>.</> : 'No shipments here.'}
              </EmptyRow>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className="bg-[#F8F9FC] text-[11px] font-bold uppercase tracking-wider text-[#5B6675]">
                    <tr><th className="px-5 py-2.5">Reference</th><th className="px-3 py-2.5">Route</th><th className="px-3 py-2.5">Status</th></tr>
                  </thead>
                  <tbody>
                    {visible.map((s) => {
                      const st = shipmentStatus(s.status)
                      const active = selected?.id === s.id
                      return (
                        <tr
                          key={s.id}
                          tabIndex={0}
                          aria-selected={active}
                          onClick={() => (window.innerWidth < 1024 ? router.push(`/orders/${s.id}`) : setSelectedId(s.id))}
                          onKeyDown={(e) => { if (e.key === 'Enter') setSelectedId(s.id) }}
                          className={`cursor-pointer border-t border-[#EEF0F5] outline-none focus-visible:bg-[#F3F5FF] ${active ? 'bg-[#F3F5FF]' : 'hover:bg-[#F8F9FC]'}`}
                        >
                          <td className="px-5 py-3.5"><b className="block text-[#14202E]">{s.tracking_id || 'Draft'}</b><span className="text-xs text-[#5B6675]">{shortDate(s.created_at)}</span></td>
                          <td className="px-3 py-3.5 text-[#3A4654]">{city(s.sender_city || s.sender_address)} → {city(s.receiver_city || s.receiver_address)}</td>
                          <td className="px-3 py-3.5"><StatusPill tone={st.tone}>{st.label}</StatusPill></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <div className="hidden lg:block">{selected && <ShipmentPanel s={selected} />}</div>
        </div>
      )}
    </div>
  )
}

export default function OrdersPage() {
  return (
    <UserAppLayout activeNav="orders" contentBgClass="bg-[#F6F7FB]">
      <ShipmentsContent />
    </UserAppLayout>
  )
}
