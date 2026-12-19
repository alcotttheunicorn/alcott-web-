'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useAdminAllShipments, useAdminAllUsers, useAdminActivityLogs, useAdminRateChecks, useFinanceSummary } from '@/hooks/use-admin'
import { useProfile } from '@/hooks/use-profile'
import { ABTN, ACARD, Stat, personName } from '@/components/admin/ui'
import { StatusPill, naira, shipmentStatus } from '@/components/dashboard/ui'
import { adminFinanceMonthly, adminListClaims, adminListAdjustments } from '@/lib/api/admin-ops-api'
import { adminListFreightQuotes } from '@/lib/api/dashboard-api'
import type { ShipmentData } from '@/lib/api/types'
import type { AdminArea } from '@/lib/api/types'

const city = (v?: string | null) => (v || '').split(',')[0].trim() || '—'
const when = (v?: string) => (v ? new Date(v).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—')
const PIPE: [string, string, string][] = [['UNPAID', 'Unpaid', 'bg-[#AEB3BF]'], ['SUBMITTED', 'Submitted', 'bg-[#3D47F2]'], ['ON_PROCESS', 'Processing', 'bg-[#F08A3C]'], ['DELIVERED', 'Delivered', 'bg-[#1E9E55]'], ['CANCELLED', 'Cancelled', 'bg-[#E5332A]']]

export default function AdminOverviewPage() {
  const { profile } = useProfile()
  const perms = profile?.admin_permissions
  const can = (a: AdminArea) => !perms || Boolean(perms.areas[a])
  const [greeting, setGreeting] = useState('Hello')
  useEffect(() => { const h = new Date().getHours(); setGreeting(h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening') }, [])

  const shipmentsQ = useAdminAllShipments()
  const usersQ = useAdminAllUsers()
  const rateQ = useAdminRateChecks({ limit: 50 })
  const logsQ = useAdminActivityLogs({ page: 1, limit: 6 })
  const monthStart = useMemo(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).toISOString() }, [])
  const financeQ = useFinanceSummary({ start_date: monthStart })
  const monthlyQ = useQuery({ queryKey: ['admin', 'finance', 'monthly'], queryFn: () => adminFinanceMonthly(6), enabled: can('finance'), retry: false })
  const rfqQ = useQuery({ queryKey: ['admin', 'freight-quotes', 'REQUESTED', ''], queryFn: () => adminListFreightQuotes({ status: 'REQUESTED', limit: 50 }), retry: false })
  const claimsQ = useQuery({ queryKey: ['admin', 'claims', 'open-count'], queryFn: () => adminListClaims({ open: true }), retry: false })
  const adjQ = useQuery({ queryKey: ['admin', 'adjustments', 'PENDING'], queryFn: () => adminListAdjustments('PENDING'), enabled: can('finance'), retry: false })

  const shipments = useMemo(() => (Array.isArray(shipmentsQ.data) ? (shipmentsQ.data as ShipmentData[]) : []), [shipmentsQ.data])
  const users = (usersQ.data?.users ?? []) as { created_at?: string }[]
  const now = new Date()
  const thisMonth = (d?: string) => { if (!d) return false; const x = new Date(d); return x.getMonth() === now.getMonth() && x.getFullYear() === now.getFullYear() }
  const count = (st: string) => shipments.filter((s) => s.status === st).length
  const inTransit = count('SUBMITTED') + count('ON_PROCESS')
  const deliveredMonth = shipments.filter((s) => s.status === 'DELIVERED' && thisMonth((s.updated_at as string) || s.created_at)).length
  const cancelled = count('CANCELLED')
  const today = new Date().toDateString()
  const rateChecks = rateQ.data?.rateChecks ?? []
  const rateToday = rateChecks.filter((r) => r.created_at && new Date(r.created_at).toDateString() === today).length
  const newUsersMonth = users.filter((u) => thisMonth(u.created_at)).length
  const f = financeQ.data
  const uncostedPaid = shipments.filter((s) => ['SUBMITTED', 'ON_PROCESS', 'DELIVERED'].includes(s.status) && (s.cost === null || s.cost === undefined)).length
  const monthly = monthlyQ.data ?? []
  const max = Math.max(1, ...monthly.map((m) => m.revenue))
  const total = shipments.length || 1
  const recent = shipments.slice(0, 6)
  const logs = logsQ.data?.data?.logs ?? []

  const todo = [
    rfqQ.data?.totalItems ? { text: `${rfqQ.data.totalItems} freight RFQ${rfqQ.data.totalItems === 1 ? '' : 's'} to price`, href: '/admin/freight-quotes' } : null,
    claimsQ.data?.summary?.open ? { text: `${claimsQ.data.summary.open} open claim${claimsQ.data.summary.open === 1 ? '' : 's'}`, href: '/admin/claims' } : null,
    adjQ.data?.data.length ? { text: `${adjQ.data.data.length} wallet adjustment${adjQ.data.data.length === 1 ? '' : 's'} to approve`, href: '/admin/payments' } : null,
    can('finance') && uncostedPaid ? { text: `${uncostedPaid} paid shipment${uncostedPaid === 1 ? '' : 's'} have no cost recorded`, href: '/admin/finance' } : null,
  ].filter(Boolean) as { text: string; href: string }[]

  return (
    <div className="p-4 lg:p-6">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold tracking-[-0.4px] text-[#14202E]">{greeting}{profile?.first_name ? `, ${profile.first_name}` : ''}</h1>
          <p className="mt-1 text-sm text-[#5B6675]">{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · here is how Alcott is doing</p>
        </div>
        <Link href="/admin/orders" className={ABTN}><Plus size={16} /> Orders</Link>
      </div>

      {todo.length > 0 && (
        <div className="mb-5 flex flex-wrap gap-2">
          {todo.map((t) => <Link key={t.href} href={t.href} className="rounded-full border border-[#F5C9A8] bg-[#FFF6EE] px-3 py-1.5 text-sm font-semibold text-[#B4470C] hover:border-[#B4470C]">{t.text} →</Link>)}
        </div>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="In transit" value={shipmentsQ.isLoading ? '…' : inTransit} note="submitted or processing" />
        <Stat label="Delivered this month" value={shipmentsQ.isLoading ? '…' : deliveredMonth} note={now.toLocaleDateString('en-GB', { month: 'long' })} />
        <Stat label="Cancelled" value={shipmentsQ.isLoading ? '…' : cancelled} note="orders" tone={cancelled ? 'red' : undefined} />
        <Stat label="Rate checks today" value={rateQ.isLoading ? '…' : rateToday} note="quotes requested" />
        <Stat label="Total users" value={usersQ.isLoading ? '…' : users.length} note={`+${newUsersMonth} this month`} />
      </div>

      {can('finance') && f && (
        <div className={`${ACARD} mb-5 grid grid-cols-2 gap-4 p-4 lg:grid-cols-5`}>
          {[
            ['Revenue', naira(f.revenue), 'paid shipments this month', ''],
            ['Cost', naira(f.cost), 'recorded', ''],
            ['Profit', f.profit === null ? '—' : naira(f.profit), 'on costed shipments', 'text-[#1E7A43]'],
            ['Uncosted revenue', naira(f.uncosted.revenue), `${f.uncosted.shipments} need a cost`, 'text-[#B4470C]'],
            ['Refunded to wallets', naira(f.cancelled_after_payment.amount), `${f.cancelled_after_payment.shipments} orders`, ''],
          ].map(([k, v, n, c]) => <div key={k}><p className="text-xs text-[#5B6675]">{k}</p><p className={`text-xl font-extrabold ${c || 'text-[#14202E]'}`}>{v}</p><p className="text-xs text-[#5B6675]">{n}</p></div>)}
        </div>
      )}

      <div className="mb-5 grid items-start gap-5 xl:grid-cols-[1.4fr_1fr]">
        {can('finance') ? (
          <section className={`${ACARD} p-5`}>
            <h2 className="font-bold text-[#14202E]">Revenue by month</h2>
            <div className="mt-5 flex h-44 items-end gap-3" role="img" aria-label="Revenue by month">
              {monthly.map((m, i) => (
                <div key={m.month} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex h-36 w-full items-end justify-center"><div title={naira(m.revenue)} className={`w-3/5 rounded-t ${i === monthly.length - 1 ? 'bg-[#3D47F2]' : 'bg-[#C7CBFB]'}`} style={{ height: `${(m.revenue / max) * 100}%` }} /></div>
                  <span className="text-xs text-[#5B6675]">{new Date(`${m.month}-01T12:00:00`).toLocaleDateString('en-GB', { month: 'short' })}</span>
                </div>
              ))}
            </div>
            <Link href="/admin/finance" className="mt-2 inline-block text-sm font-bold text-[#3D47F2] hover:underline">Open finance</Link>
          </section>
        ) : <div />}
        <section className={`${ACARD} p-5`}>
          <div className="flex items-center justify-between"><h2 className="font-bold text-[#14202E]">Shipment pipeline</h2><span className="text-xs text-[#5B6675]">{shipments.length} shipments</span></div>
          <div className="mt-4 flex h-3 overflow-hidden rounded-full">
            {PIPE.map(([st, , bg]) => <div key={st} className={bg} style={{ width: `${(count(st) / total) * 100}%` }} />)}
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-2 text-sm">
            {PIPE.map(([st, label, bg]) => <li key={st} className="flex items-center gap-2"><i className={`h-2.5 w-2.5 rounded-sm ${bg}`} />{label} <b className="ml-auto pr-4">{count(st)}</b></li>)}
          </ul>
        </section>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[1.4fr_1fr]">
        <section className={`${ACARD} overflow-hidden`}>
          <div className="flex items-center justify-between p-4"><h2 className="font-bold text-[#14202E]">Recent shipments</h2><Link href="/admin/orders" className="text-sm font-bold text-[#3D47F2] hover:underline">View all</Link></div>
          <div className="overflow-x-auto border-t border-[#EEF0F5]">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-[#F8F9FC] text-[11px] font-bold uppercase tracking-wider text-[#5B6675]"><tr><th className="px-4 py-2.5">Tracking</th><th className="px-3 py-2.5">Route</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5">Created</th></tr></thead>
              <tbody>
                {recent.map((s) => { const st = shipmentStatus(s.status); return (
                  <tr key={s.id} className="border-t border-[#EEF0F5]">
                    <td className="px-4 py-3"><Link href={`/admin/orders/${s.id}`} className="font-bold text-[#14202E] hover:text-[#3D47F2]">{s.tracking_id || '—'}</Link></td>
                    <td className="px-3 py-3"><span className="block text-[#14202E]">{city(s.sender_city || s.sender_address)} → {city(s.receiver_city || s.receiver_address)}</span><span className="text-xs text-[#5B6675]">To: {s.receiver_name || '—'}</span></td>
                    <td className="px-3 py-3"><StatusPill tone={st.tone}>{st.label}</StatusPill></td>
                    <td className="px-3 py-3 text-[#3A4654]">{when(s.created_at)}</td>
                  </tr>
                ) })}
                {!recent.length && <tr><td colSpan={4} className="p-6 text-center text-[#5B6675]">{shipmentsQ.isLoading ? 'Loading…' : 'No shipments yet.'}</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <div className="space-y-5">
          {can('settings') && (
            <section className={`${ACARD} overflow-hidden`}>
              <div className="flex items-center justify-between p-4"><h2 className="font-bold text-[#14202E]">Activity</h2><Link href="/admin/settings/activity-logs" className="text-sm font-bold text-[#3D47F2] hover:underline">View all</Link></div>
              <ul className="divide-y divide-[#EEF0F5] border-t border-[#EEF0F5]">
                {logs.slice(0, 5).map((l, i) => (
                  <li key={l.id ?? i} className="flex items-center gap-3 px-4 py-3 text-sm">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEF0FF] text-xs font-bold text-[#3D47F2]">{(personName(l.user as never).match(/\b\w/g) || []).slice(0, 2).join('').toUpperCase()}</span>
                    <span className="min-w-0"><b className="block truncate text-[#14202E]">{personName(l.user as never)}</b><span className="text-xs text-[#5B6675]">{String(l.action || '').replace(/_/g, ' ').toLowerCase()} · {when(l.created_at as string)}</span></span>
                  </li>
                ))}
                {!logs.length && <li className="p-4 text-sm text-[#5B6675]">No activity yet.</li>}
              </ul>
            </section>
          )}
          <section className={`${ACARD} overflow-hidden`}>
            <div className="flex items-center justify-between p-4"><h2 className="font-bold text-[#14202E]">Recent rate checks</h2><Link href="/admin/rates" className="text-sm font-bold text-[#3D47F2] hover:underline">View all</Link></div>
            <ul className="divide-y divide-[#EEF0F5] border-t border-[#EEF0F5]">
              {rateChecks.slice(0, 5).map((r, i) => (
                <li key={r.id ?? i} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <span className="min-w-0"><b className="block truncate text-[#14202E]">{city(r.sender_address)} → {city(r.receiver_address)}</b><span className="text-xs text-[#5B6675]">{r.weight} kg</span></span>
                  <b>{typeof r.price === 'number' ? naira(r.price) : '—'}</b>
                </li>
              ))}
              {!rateChecks.length && <li className="p-4 text-sm text-[#5B6675]">No rate checks yet.</li>}
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}
