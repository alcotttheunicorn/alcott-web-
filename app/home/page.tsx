'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Bot, CalendarCheck, FileText, Package, Plane, Plus, ShoppingCart, Truck, Wallet } from 'lucide-react'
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
    {
      label: 'On the way',
      value: shipmentsLoading ? '…' : String(onTheWay.length),
      note: nextArrival ? `Next arrives ${shortDate(nextArrival)}` : 'Nothing in transit',
      icon: Truck,
      accent: 'blue' as const,
      href: '/orders',
    },
    {
      label: 'Quotes waiting',
      value: String(quotesWaiting.length),
      note: quotesWaiting[0] ? `${quotesWaiting[0].reference} · valid to ${shortDate(quotesWaiting[0].valid_until)}` : 'No quotes to review',
      icon: Plane,
      accent: 'red' as const,
      href: '/freight-quotes',
    },
    {
      label: 'Shipped this year',
      value: shipmentsLoading ? '…' : String(shippedThisYear.length),
      note: `${naira(spentThisYear)} spent`,
      icon: CalendarCheck,
      accent: 'blue' as const,
      href: '/orders',
    },
  ]

  const actions = [
    { label: 'Send a parcel', sub: 'Local and international', href: '/shipment/new', icon: Package, tile: 'bg-[#3D47F2] text-white' },
    { label: 'Freight quote', sub: 'Air and sea cargo', href: '/freight-quotes?new=1', icon: Plane, tile: 'bg-[#E5332A] text-white' },
    { label: 'Documents', sub: 'Receipts and papers', href: '/wallet?tab=documents', icon: FileText, tile: 'bg-[#14202E] text-white' },
  ]

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#3D47F2] via-[#3640E0] to-[#232AB8] p-5 text-white shadow-[0_18px_40px_-18px_rgba(61,71,242,0.75)] sm:p-7">
        {/* Alcott red swoosh and soft rings for a branded backdrop */}
        <svg className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 sm:h-80 sm:w-80" viewBox="0 0 200 200" fill="none" aria-hidden="true">
          <path d="M30 150 C 60 40, 150 20, 190 70" stroke="#E5332A" strokeWidth="14" strokeLinecap="round" />
          <circle cx="140" cy="120" r="70" stroke="white" strokeOpacity="0.08" strokeWidth="22" />
        </svg>
        <span className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-white/[0.06]" aria-hidden="true" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#C9CCFF]">Your Alcott dashboard</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {greeting}{firstName ? `, ${firstName}` : ''}
            </h1>
            <p className="mt-1 text-[15px] text-[#DDE0FF]">{summaryParts.length ? `${summaryParts.join(' and ')}.` : 'Everything is up to date.'}</p>
          </div>

          <div className="flex flex-col gap-4 rounded-2xl bg-white/10 p-4 backdrop-blur-sm sm:flex-row sm:items-center sm:gap-6 sm:p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#3D47F2]"><Wallet size={20} aria-hidden="true" /></span>
              <div>
                <p className="text-sm text-[#DDE0FF]">Wallet balance</p>
                <p className="text-2xl font-extrabold sm:text-3xl">{balanceLoading ? '…' : naira(Number(balance) || 0)}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Link href="/topup" className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-4 text-sm font-bold text-[#3D47F2] hover:bg-[#EEF0FF] sm:flex-none">
                <Plus size={16} aria-hidden="true" /> Top up
              </Link>
              <Link href="/shipment/new" className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#E5332A] px-4 text-sm font-bold text-white shadow-[0_6px_16px_-6px_rgba(229,51,42,0.8)] hover:bg-[#C9241C] sm:flex-none">
                Ship now <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {stats.map(({ label, value, note, icon: Icon, accent, href }) => {
          const hot = accent === 'red' && value !== '0'
          return (
            <Link
              key={label}
              href={href}
              className={`${CARD} group relative flex items-center gap-4 overflow-hidden p-4 transition-shadow hover:shadow-md sm:p-5`}
            >
              <span className={`absolute inset-y-0 left-0 w-1.5 ${accent === 'red' ? 'bg-[#E5332A]' : 'bg-[#3D47F2]'}`} aria-hidden="true" />
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${accent === 'red' ? 'bg-[#FDECEA] text-[#E5332A]' : 'bg-[#EEF0FF] text-[#3D47F2]'}`}>
                <Icon size={22} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm text-[#5B6675]">{label}</p>
                <p className={`text-2xl font-extrabold sm:text-3xl ${hot ? 'text-[#E5332A]' : 'text-[#14202E]'}`}>{value}</p>
                <p className="truncate text-xs text-[#5B6675] sm:text-sm">{note}</p>
              </div>
            </Link>
          )
        })}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {actions.map(({ label, sub, href, icon: Icon, tile }) => (
          <Link key={label} href={href} className={`${CARD} group flex items-center gap-3 p-4 transition-all hover:-translate-y-0.5 hover:border-[#3D47F2] hover:shadow-md sm:p-5`}>
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${tile}`}><Icon size={20} aria-hidden="true" /></span>
            <span className="min-w-0">
              <span className="block font-bold text-[#14202E] group-hover:text-[#3D47F2]">{label}</span>
              <span className="hidden truncate text-xs text-[#5B6675] sm:block">{sub}</span>
            </span>
          </Link>
        ))}
        <div aria-disabled="true" className="relative flex cursor-not-allowed items-center gap-3 overflow-hidden rounded-[20px] border border-dashed border-[#F4B4B0] bg-[#FFF6F5] p-4 sm:p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FDECEA] text-[#E5332A]"><ShoppingCart size={20} aria-hidden="true" /></span>
          <span className="min-w-0">
            <span className="block font-bold text-[#14202E]">Shop &amp; Ship</span>
            <span className="text-xs font-semibold text-[#E5332A]">Coming soon</span>
          </span>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1.45fr_1fr]">
        <section className={`${CARD} overflow-hidden`} aria-labelledby="recent-activity">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 id="recent-activity" className="flex items-center gap-2 text-lg font-bold text-[#14202E]"><span className="h-5 w-1.5 rounded-full bg-[#E5332A]" aria-hidden="true" />Recent activity</h2>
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
                <thead className="bg-[#EEF0FF] text-[11px] font-bold uppercase tracking-wider text-[#3D47F2]">
                  <tr><th className="px-5 py-2.5">Reference</th><th className="px-3 py-2.5">Route</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5">When</th><th className="px-5 py-2.5"><span className="sr-only">Open</span></th></tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.key} className="border-t border-[#EEF0F5] transition-colors hover:bg-[#F7F8FF]">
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
          <div className="relative flex items-center gap-3 overflow-hidden bg-gradient-to-r from-[#3D47F2] to-[#2A2FC4] px-5 py-4 text-white">
            <span className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full border-[8px] border-[#E5332A]/80" aria-hidden="true" />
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
