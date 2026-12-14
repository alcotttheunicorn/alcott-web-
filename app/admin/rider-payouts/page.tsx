'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ABTN, ABTN_OUTLINE, ACARD, AINPUT, AdminTitle, Notice, Segmented, Stat } from '@/components/admin/ui'
import { Chip, clock, usePoll } from '@/components/admin/riders/shared'
import { naira } from '@/components/dashboard/ui'
import { apiErrorMessage } from '@/lib/api/dashboard-api'
import { adminRidersApi, type RiderPayout } from '@/lib/api/admin-riders-api'

type F = 'REQUESTED' | 'PAID' | 'REJECTED' | 'all'

export default function RiderPayoutsPage() {
  const [filter, setFilter] = useState<F>('REQUESTED')
  const { data, error, reload } = usePoll(() => adminRidersApi.payouts(filter === 'all' ? undefined : filter), 30000, [filter])
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  return (
    <div className="p-4 lg:p-8">
      <AdminTitle title="Rider payouts" subtitle="Riders ask to withdraw their earnings. Send the bank transfer, then mark it paid with the transfer reference." />
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {error ? <Notice kind="error">{apiErrorMessage(error)}</Notice> : null}
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat label="Waiting to be paid" value={data?.requested_count ?? '–'} tone={data?.requested_count ? 'orange' : undefined} />
        <Stat label="Amount waiting" value={naira(data?.requested_total)} />
      </div>
      <div className={`${ACARD} p-4`}>
        <div className="mb-4"><Segmented value={filter} onChange={setFilter} options={[['REQUESTED', 'Waiting'], ['PAID', 'Paid'], ['REJECTED', 'Not paid'], ['all', 'All']]} /></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead><tr className="border-b border-[#EEF0F5] text-left text-xs text-[#5B6675]"><th className="py-2">Rider</th><th>Requested</th><th>Bank account</th><th className="text-right">Amount</th><th className="text-right">Fee</th><th className="text-right">Send</th><th /></tr></thead>
            <tbody>{data?.payouts.map((p) => <PayoutRow key={p.id} p={p} onDone={(t, ok) => { setMsg({ kind: ok ? 'ok' : 'error', text: t }); if (ok) reload() }} />)}</tbody>
          </table>
          {data && !data.payouts.length && <p className="py-10 text-center text-sm text-[#5B6675]">Nothing here.</p>}
        </div>
      </div>
    </div>
  )
}

function PayoutRow({ p, onDone }: { p: RiderPayout; onDone: (text: string, ok: boolean) => void }) {
  const [refNo, setRefNo] = useState('')
  const [busy, setBusy] = useState(false)
  const decide = async (status: 'PAID' | 'REJECTED') => {
    let note: string | undefined
    if (status === 'REJECTED') {
      const n = window.prompt('Why is it not being paid? The rider sees this, and the amount goes back to their balance.')
      if (n == null) return
      note = n
    }
    setBusy(true)
    try {
      await adminRidersApi.decidePayout(p.id, { status, reference: refNo.trim() || undefined, note })
      onDone(status === 'PAID' ? `Marked ${naira(p.to_send)} to ${p.rider_name} as paid` : 'Withdrawal declined', true)
    } catch (e) {
      onDone(apiErrorMessage(e), false)
    } finally {
      setBusy(false)
    }
  }
  return (
    <tr className="border-b border-[#F3F4F7] align-top">
      <td className="py-3"><Link href={`/admin/riders/${p.rider_id}`} className="font-bold hover:text-[#3D47F2]">{p.rider_name}</Link><p className="text-xs text-[#5B6675]">{p.rider?.phone_number}</p></td>
      <td className="py-3 text-[#5B6675]">{clock(p.created_at)}</td>
      <td className="py-3"><p className="font-semibold">{p.bank_name} · {p.account_number}</p><p className="text-xs text-[#5B6675]">{p.account_name}</p></td>
      <td className="py-3 text-right">{naira(p.amount)}</td>
      <td className="py-3 text-right text-[#5B6675]">{p.fee ? naira(p.fee) : '–'}</td>
      <td className="py-3 text-right font-bold">{naira(p.to_send)}</td>
      <td className="py-3 pl-3">
        {p.status === 'REQUESTED' ? (
          <div className="flex items-center justify-end gap-2">
            <input className={`${AINPUT} h-9 w-40`} value={refNo} onChange={(e) => setRefNo(e.target.value)} placeholder="Transfer reference" aria-label="Transfer reference" />
            <button type="button" className={`${ABTN} h-9`} disabled={busy || !refNo.trim()} onClick={() => decide('PAID')}>Mark paid</button>
            <button type="button" className={`${ABTN_OUTLINE} h-9`} disabled={busy} onClick={() => decide('REJECTED')}>Decline</button>
          </div>
        ) : (
          <div className="text-right"><Chip tone={p.status === 'PAID' ? 'green' : 'red'}>{p.status === 'PAID' ? 'Paid' : 'Not paid'}</Chip><p className="mt-1 text-xs text-[#5B6675]">{p.reference || p.note || ''} · {clock(p.decided_at)}</p></div>
        )}
      </td>
    </tr>
  )
}
