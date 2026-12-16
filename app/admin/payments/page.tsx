'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Search } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ABTN, ABTN_OUTLINE, ACARD, AINPUT, AdminTitle, Notice, Segmented, Stat, personName } from '@/components/admin/ui'
import { StatusPill, naira } from '@/components/dashboard/ui'
import { adminCreateAdjustment, adminDecideAdjustment, adminListAdjustments, adminListPayments, adminListWallets } from '@/lib/api/admin-ops-api'
import { apiErrorMessage } from '@/lib/api/dashboard-api'
import { useProfile } from '@/hooks/use-profile'

type Tab = 'all' | 'payments' | 'topups' | 'refunds' | 'adjustments'
const TYPE: Record<string, string> = { FUNDING: 'Wallet top-up', SHIPMENT_PAYMENT: 'Payment', REFUND: 'Refund', WITHDRAWAL: 'Withdrawal', ADJUSTMENT: 'Adjustment', CLAIM_PAYOUT: 'Claim payout' }
const METHOD: Record<string, string> = { WALLET: 'Wallet', CARD: 'Card', ADMIN_WALLET: 'By Alcott', BANK_TRANSFER: 'Bank transfer' }
const IN = ['FUNDING', 'SHIPMENT_PAYMENT']

function AdjustForm({ onDone }: { onDone: (m: string) => void }) {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const { data: wallets = [], isFetching } = useQuery({ queryKey: ['admin', 'wallets', query], queryFn: () => adminListWallets(query || undefined), enabled: query.length > 1 })
  const [userId, setUserId] = useState('')
  const [kind, setKind] = useState<'BANK' | 'MANUAL'>('BANK')
  const [direction, setDirection] = useState<'CREDIT' | 'DEBIT'>('CREDIT')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [bankRef, setBankRef] = useState('')
  const [bankName, setBankName] = useState('')
  const [payer, setPayer] = useState('')
  const [paidOn, setPaidOn] = useState(() => new Date(Date.now() + 3600000).toISOString().slice(0, 10))
  const [error, setError] = useState('')
  const qc = useQueryClient()
  const save = useMutation({
    mutationFn: () => kind === 'BANK'
      ? adminCreateAdjustment({ user_id: userId, source: 'BANK_TRANSFER', amount: Number(amount), bank_reference: bankRef.trim(), bank_name: bankName.trim() || undefined, payer_name: payer.trim() || undefined, paid_on: paidOn || undefined, reason: reason.trim() || undefined })
      : adminCreateAdjustment({ user_id: userId, direction, amount: Number(amount), reason }),
    onSuccess: (r) => { qc.invalidateQueries({ queryKey: ['admin', 'payments'] }); qc.invalidateQueries({ queryKey: ['admin', 'adjustments'] }); onDone(r.message) },
    onError: (e) => setError(apiErrorMessage(e)),
  })
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); setError(''); if (!userId) { setError('Choose the customer'); return } save.mutate() }}>
      <div className="flex gap-2">
        <input className={AINPUT} placeholder="Customer name or email" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Find customer" />
        <button type="button" className={ABTN_OUTLINE} onClick={() => setQuery(search.trim())}>Find</button>
      </div>
      {query && (
        <select className={AINPUT} value={userId} onChange={(e) => setUserId(e.target.value)} aria-label="Customer">
          <option value="">{isFetching ? 'Searching…' : wallets.length ? 'Choose…' : 'No match'}</option>
          {wallets.map((w) => <option key={w.user_id} value={w.user_id}>{personName(w.user)} · {w.user.email} · {naira(w.balance)}</option>)}
        </select>
      )}
      <Segmented value={kind} onChange={setKind} options={[['BANK', 'Bank transfer received'], ['MANUAL', 'Other credit or debit']]} />
      {kind === 'MANUAL' && <Segmented value={direction} onChange={setDirection} options={[['CREDIT', 'Credit wallet'], ['DEBIT', 'Debit wallet']]} />}
      <label className="grid gap-1 text-sm font-semibold">{kind === 'BANK' ? 'Amount received (₦)' : 'Amount (₦)'}<input type="number" min="0" step="any" className={AINPUT} value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
      {kind === 'BANK' ? (
        <>
          <label className="grid gap-1 text-sm font-semibold">Bank transfer reference<input className={AINPUT} value={bankRef} onChange={(e) => setBankRef(e.target.value)} placeholder="Session ID or reference on the bank alert" required /></label>
          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1 text-sm font-semibold">Paid into (bank)<input className={AINPUT} value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="GTBank" /></label>
            <label className="grid gap-1 text-sm font-semibold">Date received<input type="date" className={AINPUT} value={paidOn} onChange={(e) => setPaidOn(e.target.value)} /></label>
          </div>
          <label className="grid gap-1 text-sm font-semibold">Sender name on the transfer<input className={AINPUT} value={payer} onChange={(e) => setPayer(e.target.value)} placeholder="As shown on the bank alert" /></label>
          <p className="text-xs text-[#5B6675]">Check the money is in the account before crediting. Each bank reference can only be credited once. The customer sees it as a top-up and can pay for orders from their wallet.</p>
        </>
      ) : (
        <label className="grid gap-1 text-sm font-semibold">Reason (the customer sees this)<input className={AINPUT} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Refund for failed pick-up" /></label>
      )}
      <p className="text-xs text-[#5B6675]">Amounts above the approval limit need a second finance person to approve before the wallet changes.</p>
      {error && <p role="alert" className="text-sm text-[#B42318]">{error}</p>}
      <button type="submit" disabled={save.isPending} className={`${ABTN} w-full`}>{save.isPending ? 'Saving…' : 'Submit'}</button>
    </form>
  )
}

export default function AdminPaymentsPage() {
  const qc = useQueryClient()
  const { profile } = useProfile()
  const [tab, setTab] = useState<Tab>('all')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [adjusting, setAdjusting] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const { data, isLoading, error } = useQuery({ queryKey: ['admin', 'payments', tab, query, page], queryFn: () => adminListPayments({ tab: tab === 'all' ? undefined : tab, search: query || undefined, page }) })
  const { data: pending } = useQuery({ queryKey: ['admin', 'adjustments', 'PENDING'], queryFn: () => adminListAdjustments('PENDING') })
  const decide = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) => adminDecideAdjustment(id, approve),
    onSuccess: (_r, v) => { setErr(''); setMsg(v.approve ? 'Approved and applied to the wallet.' : 'Rejected.'); qc.invalidateQueries({ queryKey: ['admin', 'adjustments'] }); qc.invalidateQueries({ queryKey: ['admin', 'payments'] }) },
    onError: (e) => { setMsg(''); setErr(apiErrorMessage(e)) },
  })
  const s = data?.summary
  const rows = data?.data ?? []
  const pendingList = pending?.data ?? []

  return (
    <div className="p-4 lg:p-6">
      <AdminTitle title="Payments and wallets" subtitle="Every payment, top-up, refund and adjustment." actions={<button type="button" className={ABTN} onClick={() => setAdjusting(true)}><Plus size={16} /> Credit wallet / bank transfer</button>} />
      {msg && <Notice kind="ok">{msg}</Notice>}
      {err && <Notice kind="error">{err}</Notice>}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Collected this month" value={s ? naira(s.collected_this_month) : '…'} note="top-ups and card payments" />
        <Stat label="Held in customer wallets" value={s ? naira(s.held_in_wallets) : '…'} note={s ? `${s.wallets_with_balance} wallets` : ''} />
        <Stat label="Adjustments to approve" value={s?.adjustments_pending ?? '…'} note={s ? `over ${naira(s.approval_limit)}` : ''} tone={s?.adjustments_pending ? 'red' : undefined} />
        <Stat label="Card payments not confirmed" value={s?.card_payments_unconfirmed ?? '…'} note="pending for over an hour" tone={s?.card_payments_unconfirmed ? 'orange' : undefined} />
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_340px]">
        <section className={`${ACARD} overflow-hidden`}>
          <div className="flex flex-wrap items-center gap-3 border-b border-[#EEF0F5] p-4">
            <Segmented value={tab} onChange={(t) => { setTab(t); setPage(1) }} options={[['all', 'All'], ['payments', 'Payments'], ['topups', 'Top-ups'], ['refunds', 'Refunds & claims'], ['adjustments', 'Adjustments']]} />
            <form className="relative ml-auto" onSubmit={(e) => { e.preventDefault(); setQuery(search.trim()); setPage(1) }}>
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A94A6]" />
              <input aria-label="Search payments" className={`${AINPUT} w-56 pl-8`} placeholder="Reference or name" value={search} onChange={(e) => setSearch(e.target.value)} />
            </form>
          </div>
          {isLoading ? <p className="p-6 text-sm text-[#5B6675]">Loading…</p> : error ? <p className="p-6 text-sm text-[#B42318]">{apiErrorMessage(error)}</p> : rows.length === 0 ? <p className="p-6 text-sm text-[#5B6675]">Nothing here.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-[#F8F9FC] text-[11px] font-bold uppercase tracking-wider text-[#5B6675]"><tr><th className="px-4 py-2.5">Reference</th><th className="px-3 py-2.5">Who and what</th><th className="px-3 py-2.5 text-right">Amount</th><th className="px-3 py-2.5">Status</th></tr></thead>
                <tbody>
                  {rows.map((t) => {
                    const credit = t.type === 'FUNDING' || t.type === 'REFUND' || t.type === 'CLAIM_PAYOUT' || (t.type === 'ADJUSTMENT' && /^Credit/.test(t.description || ''))
                    const ref = t.reference || t.id.slice(0, 8).toUpperCase()
                    return (
                      <tr key={t.id} className="border-t border-[#EEF0F5]">
                        <td className="px-4 py-3"><span className="block max-w-[160px] truncate font-mono text-xs font-bold text-[#14202E]" title={ref}>{ref}</span><span className="text-xs text-[#5B6675]">{new Date(t.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span></td>
                        <td className="px-3 py-3"><b className="block text-[#14202E]">{personName(t.user)}</b><span className="text-xs text-[#5B6675]">{TYPE[t.type] ?? t.type}{t.shipment?.tracking_id ? ` · ${t.shipment.tracking_id}` : ''}{t.freight_quote ? ` · ${t.freight_quote.reference}` : ''} · {METHOD[t.payment_method] ?? t.payment_method}</span></td>
                        <td className={`px-3 py-3 text-right font-bold ${credit && IN.includes(t.type) ? 'text-[#1E7A43]' : credit ? 'text-[#14202E]' : 'text-[#14202E]'}`}>{t.type === 'FUNDING' ? '+' : credit ? '−' : ''}{naira(t.amount)}</td>
                        <td className="px-3 py-3"><StatusPill tone={t.status === 'SUCCESSFUL' ? 'green' : t.status === 'FAILED' ? 'red' : 'orange'}>{t.status === 'SUCCESSFUL' ? 'Successful' : t.status === 'FAILED' ? 'Failed' : 'Pending'}</StatusPill></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-end gap-2 border-t border-[#EEF0F5] p-3 text-sm">
              <button type="button" className={ABTN_OUTLINE} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {data.currentPage} of {data.totalPages}</span>
              <button type="button" className={ABTN_OUTLINE} disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </section>

        <aside className={`${ACARD} p-4`}>
          <h2 className="font-bold text-[#14202E]">Waiting for approval</h2>
          {pendingList.length === 0 ? <p className="mt-2 text-sm text-[#5B6675]">Nothing to approve.</p> : (
            <ul className="mt-3 space-y-3">
              {pendingList.map((a) => {
                const own = profile && a.requested_by_name && profile.email && a.requested_by_name === [profile.first_name, profile.last_name].filter(Boolean).join(' ')
                return (
                  <li key={a.id} className="rounded-xl border border-[#EEF0F5] p-3 text-sm">
                    <p className="flex justify-between"><b>{personName(a.user)}</b><b className={a.direction === 'CREDIT' ? 'text-[#1E7A43]' : 'text-[#B42318]'}>{a.direction === 'CREDIT' ? '+' : '−'}{naira(a.amount)}</b></p>
                    <p className="text-[#3A4654]">{a.reason}</p>
                    <p className="text-xs text-[#5B6675]">Requested by {a.requested_by_name || 'a team member'}</p>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <button type="button" className={ABTN_OUTLINE} disabled={decide.isPending} onClick={() => decide.mutate({ id: a.id, approve: false })}>Reject</button>
                      <button type="button" className={ABTN} disabled={decide.isPending || Boolean(own)} title={own ? 'Someone else must approve your request' : undefined} onClick={() => { if (window.confirm(`Approve ${a.direction === 'CREDIT' ? 'crediting' : 'debiting'} ${naira(a.amount)}?`)) decide.mutate({ id: a.id, approve: true }) }}>Approve</button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </aside>
      </div>

      <Dialog open={adjusting} onOpenChange={setAdjusting}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Credit a wallet</DialogTitle></DialogHeader>
          <AdjustForm onDone={(m) => { setAdjusting(false); setErr(''); setMsg(m) }} />
        </DialogContent>
      </Dialog>
    </div>
  )
}
