'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ABTN, ACARD, AINPUT, AdminTitle, Segmented, Stat } from '@/components/admin/ui'
import { StatusPill, naira } from '@/components/dashboard/ui'
import { adminFinanceCosting, adminFinanceMonthly, adminFinanceMovements, adminFinanceSummary, adminSetShipmentCost, type CostingRow } from '@/lib/api/admin-ops-api'
import { apiErrorMessage } from '@/lib/api/dashboard-api'

const PERIODS: [string, string][] = [['month', 'This month'], ['quarter', 'Last 3 months'], ['year', 'This year'], ['all', 'All time']]

function rangeFor(p: string) {
  const now = new Date()
  if (p === 'month') return { start_date: new Date(now.getFullYear(), now.getMonth(), 1).toISOString() }
  if (p === 'quarter') return { start_date: new Date(now.getFullYear(), now.getMonth() - 2, 1).toISOString() }
  if (p === 'year') return { start_date: new Date(now.getFullYear(), 0, 1).toISOString() }
  return {}
}

function CostCell({ row }: { row: CostingRow }) {
  const qc = useQueryClient()
  const [value, setValue] = useState(row.cost === null ? '' : String(row.cost))
  const [error, setError] = useState('')
  const save = useMutation({
    mutationFn: () => adminSetShipmentCost(row.id, value === '' ? null : Number(value)),
    onSuccess: () => { setError(''); qc.invalidateQueries({ queryKey: ['admin', 'finance'] }) },
    onError: (e) => setError(apiErrorMessage(e)),
  })
  return (
    <div className="flex items-center justify-end gap-2">
      <input aria-label={`Cost for ${row.tracking_id}`} type="number" min="0" step="any" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Enter cost" className={`${AINPUT} h-9 w-32 text-right ${row.cost === null ? 'border-[#F5C9A8] bg-[#FFF8F2]' : ''}`} />
      <button type="button" disabled={save.isPending || value === (row.cost === null ? '' : String(row.cost))} onClick={() => save.mutate()} className={`${ABTN} h-9 px-3`}>Save</button>
      {error && <span role="alert" className="text-xs text-[#B42318]">{error}</span>}
    </div>
  )
}

export default function AdminFinancePage() {
  const [period, setPeriod] = useState('month')
  const [filter, setFilter] = useState<'all' | 'uncosted'>('uncosted')
  const range = rangeFor(period)
  const { data: summary } = useQuery({ queryKey: ['admin', 'finance', 'summary', period], queryFn: () => adminFinanceSummary(range) })
  const { data: monthly = [] } = useQuery({ queryKey: ['admin', 'finance', 'monthly'], queryFn: () => adminFinanceMonthly(6) })
  const { data: moves } = useQuery({ queryKey: ['admin', 'finance', 'movements', period], queryFn: () => adminFinanceMovements(range) })
  const { data: costing = [], isLoading } = useQuery({ queryKey: ['admin', 'finance', 'costing', filter], queryFn: () => adminFinanceCosting(filter === 'uncosted' ? 'uncosted' : undefined) })
  const max = Math.max(1, ...monthly.map((m) => Math.max(m.revenue, m.cost)))
  const margin = summary && summary.profit !== null && summary.revenue - summary.uncosted.revenue > 0 ? Math.round((summary.profit / (summary.revenue - summary.uncosted.revenue)) * 100) : null

  return (
    <div className="p-4 lg:p-6">
      <AdminTitle title="Finance" subtitle="Revenue, costs and profit from paid shipments" actions={<select aria-label="Period" className={`${AINPUT} w-auto`} value={period} onChange={(e) => setPeriod(e.target.value)}>{PERIODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Revenue" value={summary ? naira(summary.revenue) : '…'} note={summary ? `${summary.shipments.paid} paid shipments` : ''} />
        <Stat label="Cost" value={summary ? naira(summary.cost) : '…'} note="recorded" />
        <Stat label="Profit" value={summary ? (summary.profit === null ? '—' : naira(summary.profit)) : '…'} note={margin !== null ? `${margin}% margin on costed orders` : 'on costed orders'} tone="green" />
        <Stat label="Uncosted revenue" value={summary ? naira(summary.uncosted.revenue) : '…'} note={summary ? `${summary.uncosted.shipments} shipments need a cost` : ''} tone={summary?.uncosted.shipments ? 'orange' : undefined} />
      </div>

      <div className="mb-6 grid items-start gap-5 xl:grid-cols-[1.4fr_1fr]">
        <section className={`${ACARD} p-5`}>
          <div className="flex items-center justify-between"><h2 className="font-bold text-[#14202E]">Revenue and cost, last 6 months</h2>
            <span className="flex gap-3 text-xs"><span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-[#3D47F2]" />Revenue</span><span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-[#E5332A]" />Cost</span></span>
          </div>
          <div className="mt-5 flex h-48 items-end gap-3" role="img" aria-label="Monthly revenue and cost">
            {monthly.map((m) => (
              <div key={m.month} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex h-40 w-full items-end justify-center gap-1">
                  <div title={`Revenue ${naira(m.revenue)}`} className="w-1/3 rounded-t bg-[#3D47F2]" style={{ height: `${(m.revenue / max) * 100}%` }} />
                  <div title={`Cost ${naira(m.cost)}`} className="w-1/3 rounded-t bg-[#E5332A]" style={{ height: `${(m.cost / max) * 100}%` }} />
                </div>
                <span className="text-xs text-[#5B6675]">{new Date(`${m.month}-01T12:00:00`).toLocaleDateString('en-GB', { month: 'short' })}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-[#5B6675]">Includes paid freight quotes. Cost only counts shipments with a recorded cost.</p>
        </section>
        <section className={`${ACARD} p-5`}>
          <h2 className="font-bold text-[#14202E]">Money movements</h2>
          <dl className="mt-3 divide-y divide-[#EEF0F5] text-sm">
            {[
              ['Wallet top-ups', moves?.wallet_topups], ['Card payments', moves?.card_payments], ['Paid from wallets', moves?.wallet_payments],
              ['Marked paid by Alcott', moves?.marked_paid], ['Refunded to wallets', moves?.refunds_to_wallets], ['Claim payouts', moves?.claim_payouts],
              ['Manual adjustments', moves?.adjustments], ['Customer wallet balances now', moves?.wallet_balances_now],
            ].map(([k, v]) => <div key={k as string} className="flex justify-between py-2"><dt className="text-[#3A4654]">{k}</dt><dd className="font-bold text-[#14202E]">{v === undefined ? '…' : naira(v as number)}</dd></div>)}
          </dl>
        </section>
      </div>

      <section className={`${ACARD} overflow-hidden`}>
        <div className="flex items-center justify-between gap-3 p-4">
          <h2 className="font-bold text-[#14202E]">Shipment costing</h2>
          <Segmented value={filter} onChange={setFilter} options={[['all', 'All paid'], ['uncosted', 'Needs a cost']]} />
        </div>
        {isLoading ? <p className="p-6 text-sm text-[#5B6675]">Loading…</p> : costing.length === 0 ? <p className="border-t border-[#EEF0F5] p-6 text-sm text-[#5B6675]">{filter === 'uncosted' ? 'Every paid shipment has a cost.' : 'No paid shipments yet.'}</p> : (
          <div className="overflow-x-auto border-t border-[#EEF0F5]">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#F8F9FC] text-[11px] font-bold uppercase tracking-wider text-[#5B6675]"><tr><th className="px-4 py-2.5">Tracking</th><th className="px-3 py-2.5">Route</th><th className="px-3 py-2.5">Paid by</th><th className="px-3 py-2.5 text-right">Revenue</th><th className="px-3 py-2.5 text-right">Cost (₦)</th><th className="px-3 py-2.5 text-right">Profit</th></tr></thead>
              <tbody>
                {costing.map((r) => (
                  <tr key={r.id} className="border-t border-[#EEF0F5]">
                    <td className="px-4 py-3 font-bold text-[#14202E]">{r.tracking_id || '—'}</td>
                    <td className="px-3 py-3 text-[#3A4654]">{r.sender_city} → {r.receiver_city}</td>
                    <td className="px-3 py-3 text-[#3A4654]">{r.payment_method === 'CARD' ? 'Card' : r.payment_method === 'WALLET' ? 'Wallet' : r.payment_method === 'ADMIN_WALLET' ? 'Marked paid' : '—'}</td>
                    <td className="px-3 py-3 text-right font-semibold">{naira(r.price)}</td>
                    <td className="px-3 py-3"><CostCell row={r} /></td>
                    <td className="px-3 py-3 text-right">{r.profit === null ? '—' : <StatusPill tone={r.profit >= 0 ? 'green' : 'red'}>{naira(r.profit)}</StatusPill>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
