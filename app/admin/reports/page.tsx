'use client'

import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { ABTN_OUTLINE, ACARD, AINPUT, AdminTitle, Notice, Segmented, Stat } from '@/components/admin/ui'
import { naira } from '@/components/dashboard/ui'
import { getReport, downloadReportCsv, type ReportRow } from '@/lib/api/admin-round2-api'
import { apiErrorMessage } from '@/lib/api/dashboard-api'

type Preset = '7d' | '30d' | 'month' | 'quarter' | 'year' | 'custom'
const lagosToday = () => new Date(Date.now() + 3600000).toISOString().slice(0, 10)
const daysBefore = (day: string, n: number) => new Date(new Date(`${day}T00:00:00Z`).getTime() - n * 86400000).toISOString().slice(0, 10)
const rangeFor = (p: Preset): [string, string] => {
  const today = lagosToday()
  if (p === '7d') return [daysBefore(today, 6), today]
  if (p === 'month') return [`${today.slice(0, 7)}-01`, today]
  if (p === 'quarter') {
    const m = Math.floor((Number(today.slice(5, 7)) - 1) / 3) * 3 + 1
    return [`${today.slice(0, 4)}-${String(m).padStart(2, '0')}-01`, today]
  }
  if (p === 'year') return [`${today.slice(0, 4)}-01-01`, today]
  return [daysBefore(today, 29), today]
}
const METHOD: Record<string, string> = { WALLET: 'Wallet', CARD: 'Card (Paystack)', ADMIN_WALLET: 'Marked paid by admin', UNKNOWN: 'Not recorded' }
const FQ_STATUS: Record<string, string> = { REQUESTED: 'Waiting for price', QUOTED: 'Quoted', ACCEPTED: 'Accepted', PAID: 'Paid', DECLINED: 'Declined', CANCELLED: 'Cancelled', EXPIRED: 'Expired' }

function Bars({ rows, label }: { rows: ReportRow[]; label: (k: string) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.revenue))
  if (!rows.length) return <p className="text-sm text-[#5B6675]">No paid shipments in this range.</p>
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.key} className="text-sm">
          <div className="flex justify-between gap-3"><span className="truncate text-[#14202E]">{label(r.key)}</span><span className="shrink-0 text-[#5B6675]">{r.count.toLocaleString()} · <b className="text-[#14202E]">{naira(r.revenue)}</b></span></div>
          <div className="mt-1 h-1.5 rounded-full bg-[#F1F3F7]"><div className="h-1.5 rounded-full bg-[#3D47F2]" style={{ width: `${(r.revenue / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}

function RevenueChart({ series }: { series: { period: string; count: number; revenue: number }[] }) {
  const [hover, setHover] = useState<number | null>(null)
  if (!series.length) return <p className="py-10 text-center text-sm text-[#5B6675]">No paid shipments in this range.</p>
  const max = Math.max(1, ...series.map((s) => s.revenue))
  const h = hover != null ? series[hover] : null
  return (
    <div>
      <p className="mb-2 h-5 text-sm text-[#5B6675]">{h ? <><b className="text-[#14202E]">{h.period}</b> · {h.count} shipment{h.count === 1 ? '' : 's'} · <b className="text-[#14202E]">{naira(h.revenue)}</b></> : 'Hover a bar for the day'}</p>
      <div className="flex h-48 items-end gap-[2px]" onMouseLeave={() => setHover(null)}>
        {series.map((s, i) => (
          <button
            key={s.period}
            type="button"
            aria-label={`${s.period}: ${naira(s.revenue)}`}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            className={`min-w-[3px] flex-1 rounded-t ${hover === i ? 'bg-[#E5332A]' : 'bg-[#3D47F2]'}`}
            style={{ height: `${Math.max(2, (s.revenue / max) * 100)}%` }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-[#5B6675]"><span>{series[0].period}</span><span>{series[series.length - 1].period}</span></div>
    </div>
  )
}

export default function AdminReportsPage() {
  const [preset, setPreset] = useState<Preset>('30d')
  const [custom, setCustom] = useState<[string, string]>(rangeFor('30d'))
  const [from, to] = useMemo(() => (preset === 'custom' ? custom : rangeFor(preset)), [preset, custom])
  const [downloading, setDownloading] = useState<string | null>(null)
  const [error, setError] = useState('')
  const report = useQuery({ queryKey: ['admin', 'reports', from, to], queryFn: () => getReport({ from, to }) })
  const r = report.data

  const download = async (type: 'shipments' | 'transactions' | 'freight') => {
    setDownloading(type)
    setError('')
    try { await downloadReportCsv(type, from, to) } catch (e) { setError(apiErrorMessage(e)) } finally { setDownloading(null) }
  }

  return (
    <div className="p-4 lg:p-8">
      <AdminTitle
        title="Reports"
        subtitle="Paid shipments only (booked, in progress or delivered). Days are Lagos time."
        actions={(['shipments', 'transactions', 'freight'] as const).map((t) => (
          <button key={t} type="button" className={ABTN_OUTLINE} disabled={downloading != null} onClick={() => download(t)}>
            <Download className="h-4 w-4" /> {downloading === t ? 'Preparing…' : `${t[0].toUpperCase()}${t.slice(1)} CSV`}
          </button>
        ))}
      />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Segmented value={preset} onChange={setPreset} options={[['7d', '7 days'], ['30d', '30 days'], ['month', 'This month'], ['quarter', 'This quarter'], ['year', 'This year'], ['custom', 'Custom']]} />
        {preset === 'custom' && (
          <span className="flex items-center gap-2 text-sm">
            <input type="date" className={`${AINPUT} w-40`} value={custom[0]} max={custom[1]} onChange={(e) => setCustom([e.target.value, custom[1]])} />
            to
            <input type="date" className={`${AINPUT} w-40`} value={custom[1]} min={custom[0]} max={lagosToday()} onChange={(e) => setCustom([custom[0], e.target.value])} />
          </span>
        )}
      </div>
      {error && <Notice kind="error">{error}</Notice>}
      {report.isError && <Notice kind="error">{apiErrorMessage(report.error)}</Notice>}
      {report.isLoading && <p className="text-sm text-[#5B6675]">Loading report…</p>}
      {r && (
        <div className="space-y-6">
          {r.truncated && <Notice kind="error">This range has more than 20,000 shipments, so the totals only cover the first 20,000. Pick a shorter range.</Notice>}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Revenue" value={naira(r.totals.revenue)} note={`${r.totals.shipments.toLocaleString()} paid shipments`} />
            <Stat label="Average shipment" value={naira(r.totals.average_order)} note={`${naira(r.totals.discounts)} in promo discounts`} />
            <Stat
              label="Gross margin"
              value={r.totals.gross_margin == null ? '—' : naira(r.totals.gross_margin)}
              note={r.totals.gross_margin == null ? 'No carrier costs entered yet' : `On the ${r.totals.margin_coverage}% of shipments with a cost entered`}
              tone={r.totals.gross_margin != null && r.totals.gross_margin < 0 ? 'red' : undefined}
            />
            <Stat label="Customers" value={r.totals.customers.toLocaleString()} note={`${r.totals.new_customers} new · ${r.totals.returning_customers} returning`} />
          </div>
          <div className={`${ACARD} p-5`}>
            <h2 className="mb-3 font-bold text-[#14202E]">Revenue by {r.range.group_by}</h2>
            <RevenueChart series={r.series} />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className={`${ACARD} p-5`}><h2 className="mb-3 font-bold text-[#14202E]">Top routes</h2><Bars rows={r.top_routes} label={(k) => k} /></div>
            <div className={`${ACARD} p-5`}><h2 className="mb-3 font-bold text-[#14202E]">Categories</h2><Bars rows={r.categories} label={(k) => k} /></div>
            <div className={`${ACARD} p-5`}><h2 className="mb-3 font-bold text-[#14202E]">Payment methods</h2><Bars rows={r.payment_methods} label={(k) => METHOD[k] ?? k} /></div>
            <div className={`${ACARD} p-5`}>
              <h2 className="mb-3 font-bold text-[#14202E]">Bookings and sign-ups</h2>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-[#5B6675]">New sign-ups</dt><dd className="text-lg font-bold">{r.funnel.signups.toLocaleString()}</dd></div>
                <div><dt className="text-[#5B6675]">Paid shipments</dt><dd className="text-lg font-bold">{r.funnel.paid.toLocaleString()}</dd></div>
                <div><dt className="text-[#5B6675]">Started, not paid</dt><dd className="text-lg font-bold">{r.funnel.unpaid_drafts.toLocaleString()}</dd></div>
                <div><dt className="text-[#5B6675]">Cancelled</dt><dd className="text-lg font-bold">{r.funnel.cancelled.toLocaleString()}</dd></div>
                <div><dt className="text-[#5B6675]">Wallet top-ups</dt><dd className="text-lg font-bold">{naira(r.wallet_funding.amount)}</dd><dd className="text-xs text-[#5B6675]">{r.wallet_funding.count} top-ups</dd></div>
                <div><dt className="text-[#5B6675]">Insurance fees</dt><dd className="text-lg font-bold">{naira(r.totals.insurance_fees)}</dd></div>
              </dl>
            </div>
            <div className={`${ACARD} p-5`}>
              <h2 className="mb-1 font-bold text-[#14202E]">Air and sea freight</h2>
              <p className="mb-3 text-sm text-[#5B6675]">{r.freight.requests} requests · {r.freight.won} accepted or paid · <b className="text-[#14202E]">{r.freight.conversion}%</b> won</p>
              <ul className="space-y-1 text-sm">{r.freight.by_status.map((s) => <li key={s.status} className="flex justify-between"><span>{FQ_STATUS[s.status] ?? s.status}</span><b>{s.count}</b></li>)}</ul>
            </div>
            <div className={`${ACARD} p-5`}>
              <h2 className="mb-1 font-bold text-[#14202E]">Claims</h2>
              <p className="mb-3 text-sm text-[#5B6675]">{r.claims.count} claims · <b className="text-[#14202E]">{r.claims.rate}</b> per 100 paid shipments</p>
              <ul className="space-y-1 text-sm">{r.claims.by_status.map((s) => <li key={s.status} className="flex justify-between"><span>{s.status.replace('_', ' ').toLowerCase()}</span><b>{s.count}{s.approved ? ` · ${naira(s.approved)}` : ''}</b></li>)}</ul>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
