'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { Bot, FileText, Package, Plane, ShoppingCart } from 'lucide-react'
import { UserAppLayout } from '@/components/layout/UserAppLayout'
import { useProfile } from '@/hooks/use-profile'
import { useWalletBalance } from '@/hooks/use-wallet'
import { useShipments } from '@/hooks/use-shipments'
import { useFreightQuotes } from '@/hooks/use-dashboard'
import { CARD, StatusPill, naira, quoteStatus, shipmentStatus, shortDate } from '@/components/dashboard/ui'
import type { ShipmentData } from '@/lib/api/types'
import type { FreightQuote } from '@/lib/api/dashboard-api'

type Row = { key: string; reference: string; route: string; status: { label: string; tone: Parameters<typeof StatusPill>[0]['tone'] }; when: string; href: string; date: number }

const city = (value?: string | null) => (value || '').split(',')[0].trim() || '—'

function shipmentRow(s: ShipmentData): Row {
  return {
    key: `s-${s.id}`,
    reference: s.tracking_id || 'Draft',
    route: `${city(s.sender_city || s.sender_address)} → ${city(s.receiver_city || s.receiver_address)}`,
    status: shipmentStatus(s.status),
    when: s.status === 'DELIVERED' ? shortDate(s.updated_at as string | undefined) : s.estimated_delivery_date ? `Arrives ${shortDate(s.estimated_delivery_date)}` : shortDate(s.created_at),
    href: `/orders/${s.id}`,
    date: new Date(s.created_at || 0).getTime(),
  }
}

function quoteRow(q: FreightQuote): Row {
  return {
    key: `q-${q.id}`,
    reference: q.reference,
    route: `${city(q.origin_address)} → ${city(q.destination_address)} · ${q.mode === 'AIR' ? 'air' : 'sea'} freight`,
    status: quoteStatus(q.status),
    when: q.status === 'QUOTED' && q.valid_until ? `Valid to ${shortDate(q.valid_until)}` : shortDate(q.created_at),
    href: `/freight-quotes/${q.id}`,
    date: new Date(q.created_at).getTime(),
  }
}

function DashboardContent() {
  const { profile } = useProfile()
  const { data: balance, isLoading: balanceLoading } = useWalletBalance()
  const { data: shipments = [], isLoading: shipmentsLoading } = useShipments({ limit: 50 })
  const { data: quotes } = useFreightQuotes()
  const [greeting, setGreeting] = useState('Hello')

  useEffect(() => {
    const hour = new Date().getHours()
    setGreeting(hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening')
  }, [])

  const list = shipments as ShipmentData[]
  const quoteList = quotes?.data ?? []
  const onTheWay = list.filter((s) => s.status === 'SUBMITTED' || s.status === 'ON_PROCESS')
  const quotesWaiting = quoteList.filter((q) => q.status === 'QUOTED')
  const thisYear = new Date().getFullYear()
  const shippedThisYear = list.filter((s) => s.status !== 'UNPAID' && s.status !== 'CANCELLED' && new Date(s.created_at || 0).getFullYear() === thisYear)
  const spentThisYear = shippedThisYear.reduce((sum, s) => sum + (Number(s.price) || 0), 0)
  const nextArrival = onTheWay
    .map((s) => s.estimated_delivery_date)
    .filter(Boolean)
    .sort()[0]

  const rows = useMemo(
    () => [...list.map(shipmentRow), ...quoteList.map(quoteRow)].sort((a, b) => b.date - a.date).slice(0, 6),
    [list, quoteList],
  )

  const firstName = profile?.first_name?.trim()
  const summaryParts = [
    onTheWay.length ? `${onTheWay.length} shipment${onTheWay.length === 1 ? '' : 's'} on the way` : '',
    quotesWaiting.length ? `${quotesWaiting.length} quote${quotesWaiting.length === 1 ? '' : 's'} waiting for you` : '',
  ].filter(Boolean)

  const stats = [
    { label: 'Wallet', value: balanceLoading ? '…' : naira(Number(balance) || 0), note: <Link href="/topup" className="font-semibold text-[#3D47F2] hover:underline">Top up</Link> },
    { label: 'On the way', value: shipmentsLoading ? '…' : String(onTheWay.length), note: nextArrival ? `Next arrives ${shortDate(nextArrival)}` : 'Nothing in transit' },
    {
      label: 'Quotes waiting',
      value: String(quotesWaiting.length),
      note: quotesWaiting[0] ? `${quotesWaiting[0].reference} · valid to ${shortDate(quotesWaiting[0].valid_until)}` : 'No quotes to review',
      highlight: quotesWaiting.length > 0,
    },
    { label: 'Shipped this year', value: shipmentsLoading ? '…' : String(shippedThisYear.length), note: `${naira(spentThisYear)} spent` },
  ]

  const actions = [
    { label: 'Send a parcel', href: '/shipment/new', icon: Package, tint: 'bg-[#EEF0FF] text-[#3D47F2]' },
    { label: 'Freight quote', href: '/freight-quotes?new=1', icon: Plane, tint: 'bg-[#EEF0FF] text-[#3D47F2]' },
    { label: 'Documents', href: '/wallet?tab=documents', icon: FileText, tint: 'bg-[#E6F4EC] text-[#1E6B3C]' },
  ]

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#14202E] sm:text-3xl">
          {greeting}{firstName ? `, ${firstName}` : ''}
        </h1>
        <p className="mt-1 text-[15px] text-[#5B6675]">{summaryParts.length ? `${summaryParts.join(' and ')}.` : 'Everything is up to date.'}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className={`${CARD} p-4 sm:p-5`}>
            <p className="text-sm text-[#5B6675]">{s.label}</p>
            <p className={`mt-1 text-2xl font-extrabold sm:text-3xl ${s.highlight ? 'text-[#B4470C]' : 'text-[#14202E]'}`}>{s.value}</p>
            <p className="mt-1 truncate text-xs text-[#5B6675] sm:text-sm">{s.note}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {actions.map(({ label, href, icon: Icon, tint }) => (
          <Link key={label} href={href} className={`${CARD} flex items-center gap-3 p-4 font-bold text-[#14202E] transition-colors hover:border-[#3D47F2] sm:p-5`}>
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tint}`}><Icon size={20} aria-hidden="true" /></span>
            {label}
          </Link>
        ))}
        <div aria-disabled="true" className={`${CARD} flex cursor-not-allowed items-center gap-3 p-4 font-bold text-[#8A94A6] sm:p-5`}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDECEA] text-[#E5332A] opacity-60"><ShoppingCart size={20} aria-hidden="true" /></span>
          <span className="min-w-0">Shop &amp; Ship<span className="block text-xs font-semibold">Coming soon</span></span>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1.45fr_1fr]">
        <section className={`${CARD} overflow-hidden`} aria-labelledby="recent-activity">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 id="recent-activity" className="text-lg font-bold text-[#14202E]">Recent activity</h2>
            <Link href="/orders" className="text-sm font-bold text-[#3D47F2] hover:underline">All shipments</Link>
          </div>
          {rows.length === 0 ? (
            <div className="border-t border-[#EEF0F5] px-5 py-10 text-center">
              <p className="text-[15px] text-[#5B6675]">{shipmentsLoading ? 'Loading…' : 'No shipments or quotes yet.'}</p>
              {!shipmentsLoading && (
                <Link href="/shipment/new" className="mt-4 inline-flex h-11 items-center rounded-full bg-[#3D47F2] px-5 text-sm font-bold text-white hover:bg-[#2A33D6]">Send your first parcel</Link>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-[#F8F9FC] text-[11px] font-bold uppercase tracking-wider text-[#5B6675]">
                  <tr><th className="px-5 py-2.5">Reference</th><th className="px-3 py-2.5">Route</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5">When</th><th className="px-5 py-2.5"><span className="sr-only">Open</span></th></tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.key} className="border-t border-[#EEF0F5]">
                      <td className="px-5 py-3.5 font-bold text-[#14202E]">{r.reference}</td>
                      <td className="px-3 py-3.5 text-[#3A4654]">{r.route}</td>
                      <td className="px-3 py-3.5"><StatusPill tone={r.status.tone}>{r.status.label}</StatusPill></td>
                      <td className="px-3 py-3.5 text-[#3A4654]">{r.when}</td>
                      <td className="px-5 py-3.5 text-right"><Link href={r.href} className="font-bold text-[#3D47F2] hover:underline">View</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className={`${CARD} overflow-hidden`} aria-labelledby="assistant">
          <div className="flex items-center gap-3 bg-[#3D47F2] px-5 py-4 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15"><Bot size={18} aria-hidden="true" /></span>
            <div>
              <h2 id="assistant" className="font-bold">Alcott assistant</h2>
              <p className="text-xs text-[#DDE0FF]">Coming soon</p>
            </div>
          </div>
          <div className="space-y-4 p-5">
            <p className="text-[15px] leading-relaxed text-[#3A4654]">
              Soon you&apos;ll be able to ask about your quotes, tracking and charges here and get an instant answer.
            </p>
            <p className="text-[15px] leading-relaxed text-[#3A4654]">Until then, our team is a message away.</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Link href="/inbox" className="flex h-11 items-center justify-center rounded-full border border-[#3D47F2] text-sm font-bold text-[#3D47F2] hover:bg-[#F3F5FF]">Message support</Link>
              <a href="https://wa.me/2349060007571" target="_blank" rel="noopener noreferrer" className="flex h-11 items-center justify-center rounded-full bg-[#25D366] text-sm font-bold text-white hover:bg-[#1EBE5A]">WhatsApp us</a>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

export default function HomePage() {
  return (
    <UserAppLayout activeNav="home" contentBgClass="bg-[#F6F7FB]">
      <DashboardContent />
    </UserAppLayout>
  )
}
