'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, Loader2, X } from 'lucide-react'
import { ACARD, ABTN, ABTN_OUTLINE, AINPUT, AdminTitle, Chip, Notice, Stat } from '@/components/admin/ui'
import { apiError, hubApi, type PromiseRow } from '@/lib/api/hub-api'

const REASONS = ['Customs hold', 'Flight delay or offload', 'Customer not available', 'Unpaid top-up', 'Wrong address', 'Waiting for documents', 'Rider or truck delay', 'Weather']
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

export default function PromisesPage() {
  const [acting, setActing] = useState<PromiseRow | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const { data, isLoading } = useQuery({ queryKey: ['admin', 'promises'], queryFn: hubApi.promises })
  const rows = data?.shipments ?? []
  const totalLate = (data?.reasons ?? []).reduce((s, r) => s + r.count, 0)

  return (
    <div className="p-4 lg:p-6">
      <AdminTitle
        title="Delivery promises"
        badge="NEW"
        subtitle="Shipments that are late or at risk of missing the date we promised"
        actions={<span className={ABTN_OUTLINE}><CalendarDays className="h-4 w-4" /> Last 30 days</span>}
      />
      {notice && <Notice kind="ok">{notice}</Notice>}

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Stat label="On time" value={data?.on_time_pct !== null && data?.on_time_pct !== undefined ? `${data.on_time_pct}%` : '—'} tone="green" note={data ? `${data.delivered_30d} delivered, last 30 days` : ' '} />
        <Stat label="Late now" value={data?.late_now ?? '—'} tone="red" note="need action today" />
        <Stat label="At risk" value={data?.at_risk ?? '—'} tone="orange" note="due today or tomorrow" />
        <Stat label="Average delay" value={data?.average_delay_days !== null && data?.average_delay_days !== undefined ? `${data.average_delay_days} days` : '—'} note="when late" />
      </div>

      <section className={`${ACARD} mt-5 overflow-hidden`}>
        <h2 className="px-5 py-4 text-[17px] font-semibold text-[#14202E]">Late and at risk</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-y border-[#E6E8EE] text-left">
                <th className="px-4 py-3">Shipment</th>
                <th className="px-4 py-3">Receiver</th>
                <th className="px-4 py-3">Promised</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Why</th>
                <th className="px-4 py-3"><span className="sr-only">Act</span></th>
              </tr>
            </thead>
            <tbody>
              {isLoading && <tr><td colSpan={6} className="px-4 py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-[#5B6675]" /></td></tr>}
              {!isLoading && !rows.length && <tr><td colSpan={6} className="px-4 py-10 text-center text-[#5B6675]">Nothing late or at risk. Shipments show here when their promised date is today, tomorrow or passed.</td></tr>}
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-[#EEF0F5] last:border-0">
                  <td className="px-4 py-3.5">
                    <Link href={`/admin/orders/${r.id}`} className="font-semibold text-[#14202E] hover:text-[#3D47F2]">{r.tracking_id}</Link>
                    <p className="text-xs text-[#5B6675]">{r.route}</p>
                  </td>
                  <td className="px-4 py-3.5 text-[#475467]">{r.receiver_name || '—'}</td>
                  <td className="px-4 py-3.5 text-[#475467]">{day(r.estimated_delivery_date)}</td>
                  <td className="px-4 py-3.5">{r.state === 'LATE' ? <Chip tone="r">{r.days_late} day{r.days_late === 1 ? '' : 's'} late</Chip> : <Chip tone="o">At risk</Chip>}</td>
                  <td className="px-4 py-3.5">{r.late_reason ? <span className="text-[#14202E]">{r.late_reason}</span> : <span className="text-[#B4470C]">No reason recorded</span>}</td>
                  <td className="px-4 py-3.5 text-right">
                    <button type="button" onClick={() => setActing(r)} className="h-9 rounded-[10px] border border-[#D5D9E2] bg-white px-3 text-sm font-semibold hover:bg-[#F7F8FB]">Act</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className={`${ACARD} overflow-hidden`}>
          <h2 className="border-b border-[#E6E8EE] px-5 py-4 text-[17px] font-semibold text-[#14202E]">On time by route</h2>
          <div className="space-y-3 p-5">
            {!data?.by_route.length && <p className="text-sm text-[#5B6675]">Shows once shipments with a promised date are delivered.</p>}
            {data?.by_route.map((g) => (
              <div key={g.route} className="grid grid-cols-[130px_1fr_44px] items-center gap-3 text-sm">
                <span className="truncate text-[#14202E]" title={`${g.kept} of ${g.total} on time`}>{g.route}</span>
                <div className="h-2 overflow-hidden rounded-full bg-[#EEF0F5]">
                  <div className={`h-full rounded-full ${g.pct >= 95 ? 'bg-[#1E7A43]' : g.pct >= 88 ? 'bg-[#3D47F2]' : 'bg-[#F0782B]'}`} style={{ width: `${g.pct}%` }} />
                </div>
                <span className="text-right font-semibold">{g.pct}%</span>
              </div>
            ))}
          </div>
        </section>
        <section className={`${ACARD} overflow-hidden`}>
          <h2 className="border-b border-[#E6E8EE] px-5 py-4 text-[17px] font-semibold text-[#14202E]">Why shipments were late</h2>
          <ul className="px-5 py-3">
            {!data?.reasons.length && <li className="py-2 text-sm text-[#5B6675]">No late shipments in the last 30 days.</li>}
            {data?.reasons.map((r) => (
              <li key={r.reason} className="flex justify-between border-b border-[#EEF0F5] py-2.5 text-sm last:border-0">
                <span className="text-[#14202E]">{r.reason}</span>
                <span className="font-semibold">{Math.round((r.count / Math.max(1, totalLate)) * 100)}%</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="mt-4 text-xs text-[#5B6675]">On time means delivered by the end of the promised day. Only shipments with a promised delivery date are counted.</p>

      {acting && <ActDialog row={acting} onClose={() => setActing(null)} onSaved={(t) => { setActing(null); setNotice(t) }} />}
    </div>
  )
}

function ActDialog({ row, onClose, onSaved }: { row: PromiseRow; onClose: () => void; onSaved: (t: string) => void }) {
  const qc = useQueryClient()
  const [reason, setReason] = useState(row.late_reason || '')
  const [date, setDate] = useState('')
  const save = useMutation({
    mutationFn: () => hubApi.setLate(row.id, { late_reason: reason, ...(date ? { estimated_delivery_date: date } : {}) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'promises'] }); onSaved(`${row.tracking_id} updated.`) },
  })
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14202E]/40 p-4" role="dialog" aria-modal="true" aria-labelledby="act-title">
      <form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="act-title" className="text-lg font-semibold">{row.tracking_id}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 hover:bg-[#F1F3F7]"><X className="h-5 w-5" /></button>
        </div>
        {save.isError && <Notice kind="error">{apiError(save.error)}</Notice>}
        <p className="mb-4 text-sm text-[#5B6675]">{row.route} · promised {day(row.estimated_delivery_date)}</p>
        <label className="block"><span className="mb-1.5 block text-sm font-medium">Why is it late?</span>
          <input list="late-reasons" value={reason} onChange={(e) => setReason(e.target.value)} className={AINPUT} />
          <datalist id="late-reasons">{REASONS.map((r) => <option key={r} value={r} />)}</datalist>
        </label>
        <label className="mt-3 block"><span className="mb-1.5 block text-sm font-medium">New promised date (optional)</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={AINPUT} />
        </label>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Link href={`/admin/orders/${row.id}`} className={ABTN_OUTLINE}>Open shipment</Link>
          <button type="submit" disabled={save.isPending} className={ABTN}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save</button>
        </div>
      </form>
    </div>
  )
}
