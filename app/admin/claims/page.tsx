'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ABTN, ABTN_OUTLINE, ACARD, AINPUT, AdminTitle, Notice, Segmented, Stat, personName } from '@/components/admin/ui'
import { StatusPill, longDate, naira } from '@/components/dashboard/ui'
import { adminListClaims, adminPayClaim, adminUpdateClaim, CLAIM_TYPE_LABEL, type Claim, type ClaimStatus } from '@/lib/api/admin-ops-api'
import { apiErrorMessage } from '@/lib/api/dashboard-api'
import { useProfile } from '@/hooks/use-profile'

type Filter = 'all' | 'NEW' | 'INVESTIGATING' | 'MORE_INFO' | 'APPROVED' | 'closed'
const STATUS: Record<ClaimStatus, { label: string; tone: 'green' | 'blue' | 'orange' | 'red' | 'grey' }> = {
  NEW: { label: 'New', tone: 'red' }, INVESTIGATING: { label: 'Investigating', tone: 'orange' }, MORE_INFO: { label: 'Waiting for customer', tone: 'grey' },
  APPROVED: { label: 'Approved, to pay', tone: 'blue' }, REJECTED: { label: 'Rejected', tone: 'grey' }, PAID: { label: 'Paid', tone: 'green' }, CLOSED: { label: 'Closed', tone: 'grey' },
}

function ClaimPanel({ claim, canPay, onSaved }: { claim: Claim; canPay: boolean; onSaved: (m: string) => void }) {
  const qc = useQueryClient()
  const [decision, setDecision] = useState<'INVESTIGATING' | 'APPROVED_FULL' | 'APPROVED_PART' | 'REJECTED' | 'MORE_INFO'>('INVESTIGATING')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState(claim.decision_note ?? '')
  const [internal, setInternal] = useState(claim.internal_notes ?? '')
  const [payTo, setPayTo] = useState<'WALLET' | 'BANK'>('WALLET')
  const [error, setError] = useState('')
  useEffect(() => { setNote(claim.decision_note ?? ''); setInternal(claim.internal_notes ?? ''); setAmount(''); setError('') }, [claim.id, claim.decision_note, claim.internal_notes])

  const done = (m: string) => { setError(''); qc.invalidateQueries({ queryKey: ['admin', 'claims'] }); onSaved(m) }
  const save = useMutation({
    mutationFn: () => {
      const status = decision === 'APPROVED_FULL' || decision === 'APPROVED_PART' ? 'APPROVED' : decision
      return adminUpdateClaim(claim.id, {
        status,
        approved_amount: decision === 'APPROVED_FULL' ? claim.amount_claimed : decision === 'APPROVED_PART' ? Number(amount) : undefined,
        decision_note: note.trim() || undefined,
        internal_notes: internal,
      })
    },
    onSuccess: () => done('Decision saved. The customer has been emailed where needed.'),
    onError: (e) => setError(apiErrorMessage(e)),
  })
  const pay = useMutation({ mutationFn: () => adminPayClaim(claim.id, payTo), onSuccess: () => done('Claim paid.'), onError: (e) => setError(apiErrorMessage(e)) })
  const st = STATUS[claim.status]
  const settled = ['PAID', 'CLOSED', 'REJECTED'].includes(claim.status)

  return (
    <aside className={`${ACARD} p-5 xl:sticky xl:top-24`}>
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-bold text-[#14202E]">{claim.reference} · {CLAIM_TYPE_LABEL[claim.type].toLowerCase()}</h2>
        <StatusPill tone={st.tone}>{st.label}</StatusPill>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
        <div><dt className="text-[#5B6675]">Customer</dt><dd className="font-semibold">{personName(claim.user)}</dd></div>
        <div><dt className="text-[#5B6675]">Order</dt><dd className="font-semibold">{claim.shipment ? <Link href={`/admin/orders/${claim.shipment.id}`} className="text-[#3D47F2] underline">{claim.shipment.tracking_id}</Link> : claim.freight_quote ? <Link href={`/admin/freight-quotes/${claim.freight_quote.id}`} className="text-[#3D47F2] underline">{claim.freight_quote.reference}</Link> : '—'}</dd></div>
        <div><dt className="text-[#5B6675]">Claimed</dt><dd className="font-semibold">{naira(claim.amount_claimed)}</dd></div>
        <div><dt className="text-[#5B6675]">Insurance</dt><dd className="font-semibold">{claim.shipment?.insured ? `Yes · ${naira(claim.shipment.insurance_fee ?? 0)} paid` : 'No'}</dd></div>
        {claim.shipment?.shipment_value ? <div><dt className="text-[#5B6675]">Declared value</dt><dd className="font-semibold">{claim.shipment.shipment_value.toLocaleString()} {claim.shipment.shipment_value_currency ?? 'NGN'}</dd></div> : null}
        <div><dt className="text-[#5B6675]">Reported</dt><dd className="font-semibold">{longDate(claim.created_at)}{claim.reported_late && <span className="ml-1 text-xs text-[#B4470C]">(late)</span>}</dd></div>
      </dl>
      <p className="mt-3 whitespace-pre-line rounded-xl bg-[#F8F9FC] p-3 text-sm text-[#3A4654]">{claim.description}</p>
      {claim.photos && claim.photos.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {claim.photos.map((p, i) => <a key={i} href={p.url} target="_blank" rel="noopener noreferrer"><img src={p.url} alt={`Claim photo ${i + 1}`} className="aspect-square w-full rounded-lg object-cover" /></a>)}
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-[#B42318]">{error}</p>}

      {claim.status === 'APPROVED' ? (
        <div className="mt-4 space-y-3 border-t border-[#EEF0F5] pt-4">
          <p className="text-sm">Approved <b>{naira(claim.approved_amount)}</b>.</p>
          {canPay ? (
            <>
              <label className="grid gap-1 text-sm font-semibold">Pay to<select className={AINPUT} value={payTo} onChange={(e) => setPayTo(e.target.value as 'WALLET' | 'BANK')}><option value="WALLET">Alcott wallet (instant)</option><option value="BANK">Bank transfer (record only; send it yourself)</option></select></label>
              <button type="button" className={`${ABTN} w-full`} disabled={pay.isPending} onClick={() => { if (window.confirm(`Pay ${naira(claim.approved_amount)} ${payTo === 'WALLET' ? 'to the customer\'s wallet' : 'by bank transfer'}?`)) pay.mutate() }}>{pay.isPending ? 'Paying…' : `Pay ${naira(claim.approved_amount)}`}</button>
            </>
          ) : <p className="text-sm text-[#5B6675]">Finance will pay this claim.</p>}
        </div>
      ) : !settled ? (
        <form className="mt-4 space-y-3 border-t border-[#EEF0F5] pt-4" onSubmit={(e) => { e.preventDefault(); setError(''); save.mutate() }}>
          <label className="grid gap-1 text-sm font-semibold">Decision
            <select className={AINPUT} value={decision} onChange={(e) => setDecision(e.target.value as typeof decision)}>
              <option value="INVESTIGATING">Investigating</option>
              <option value="MORE_INFO">Ask the customer for more information</option>
              <option value="APPROVED_FULL">Approve in full · {naira(claim.amount_claimed)}</option>
              <option value="APPROVED_PART">Approve part</option>
              <option value="REJECTED">Reject</option>
            </select>
          </label>
          {decision === 'APPROVED_PART' && <label className="grid gap-1 text-sm font-semibold">Amount (₦)<input type="number" min="0" step="any" className={AINPUT} value={amount} onChange={(e) => setAmount(e.target.value)} /></label>}
          <label className="grid gap-1 text-sm font-semibold">Note to customer<textarea rows={3} className={`${AINPUT} h-auto py-2`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="We have approved ₦60,000 based on the repair estimate you sent." /></label>
          <label className="grid gap-1 text-sm font-semibold">Internal notes<textarea rows={2} className={`${AINPUT} h-auto py-2`} value={internal} onChange={(e) => setInternal(e.target.value)} /></label>
          <button type="submit" className={`${ABTN} w-full`} disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save decision'}</button>
          <p className="text-xs text-[#5B6675]">Our liability limits and claim deadlines are in sections 16 and 17 of the Terms of use.</p>
        </form>
      ) : (
        <p className="mt-4 border-t border-[#EEF0F5] pt-4 text-sm text-[#5B6675]">{claim.status === 'PAID' ? `Paid ${naira(claim.approved_amount)} on ${longDate(claim.paid_at)}.` : claim.decision_note || 'Closed.'}</p>
      )}
    </aside>
  )
}

export default function AdminClaimsPage() {
  const { profile } = useProfile()
  const canPay = !profile?.admin_permissions || profile.admin_permissions.areas.finance === 'EDIT'
  const [filter, setFilter] = useState<Filter>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  const { data, isLoading, error } = useQuery({ queryKey: ['admin', 'claims', filter], queryFn: () => adminListClaims(filter === 'all' || filter === 'closed' ? {} : { status: filter }) })
  const list = (data?.data ?? []).filter((c) => (filter === 'closed' ? ['PAID', 'CLOSED', 'REJECTED'].includes(c.status) : true))
  const selected = list.find((c) => c.id === selectedId) ?? list[0]
  const s = data?.summary

  return (
    <div className="p-4 lg:p-6">
      <AdminTitle title="Claims" subtitle="Damage, loss and delay reports, and insurance claims" />
      {msg && <Notice kind="ok">{msg}</Notice>}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Open claims" value={s?.open ?? '…'} note={s ? `${s.open_insured} insured` : ''} tone={s?.open ? 'red' : undefined} />
        <Stat label="Paid this year" value={s ? naira(s.paid_this_year) : '…'} note={s ? `${s.paid_count_this_year} claims` : ''} />
        <Stat label="Average time to decide" value={s?.avg_days_to_decide === null || s?.avg_days_to_decide === undefined ? '—' : `${s.avg_days_to_decide} days`} note="target 7 days" />
        <Stat label="Claims per 100 orders" value={s?.per_100_orders ?? '—'} note="last 90 days" />
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[1.3fr_1fr]">
        <section className={`${ACARD} overflow-hidden`}>
          <div className="border-b border-[#EEF0F5] p-4">
            <Segmented value={filter} onChange={(f) => { setFilter(f); setSelectedId(null) }} options={[['all', 'All'], ['NEW', 'New'], ['INVESTIGATING', 'Investigating'], ['MORE_INFO', 'Waiting'], ['APPROVED', 'To pay'], ['closed', 'Closed']]} />
          </div>
          {isLoading ? <p className="p-6 text-sm text-[#5B6675]">Loading…</p> : error ? <p className="p-6 text-sm text-[#B42318]">{apiErrorMessage(error)}</p> : list.length === 0 ? <p className="p-6 text-sm text-[#5B6675]">No claims here.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="bg-[#F8F9FC] text-[11px] font-bold uppercase tracking-wider text-[#5B6675]"><tr><th className="px-4 py-2.5">Claim</th><th className="px-3 py-2.5">Type and customer</th><th className="px-3 py-2.5 text-right">Claimed</th><th className="px-3 py-2.5">Cover</th><th className="px-3 py-2.5">Status</th></tr></thead>
                <tbody>
                  {list.map((c) => (
                    <tr key={c.id} onClick={() => setSelectedId(c.id)} className={`cursor-pointer border-t border-[#EEF0F5] ${selected?.id === c.id ? 'bg-[#F3F5FF]' : 'hover:bg-[#F8F9FC]'}`}>
                      <td className="px-4 py-3 font-mono text-xs font-bold">{c.reference}</td>
                      <td className="px-3 py-3"><b className="block text-[#14202E]">{CLAIM_TYPE_LABEL[c.type]}{c.reported_late && <span className="ml-1 text-xs font-normal text-[#B4470C]">late</span>}</b><span className="text-xs text-[#5B6675]">{personName(c.user)} · {c.shipment?.tracking_id || c.freight_quote?.reference || '—'}</span></td>
                      <td className="px-3 py-3 text-right font-semibold">{naira(c.amount_claimed)}</td>
                      <td className="px-3 py-3"><StatusPill tone={c.shipment?.insured ? 'green' : 'grey'}>{c.shipment?.insured ? 'Insured' : 'Not insured'}</StatusPill></td>
                      <td className="px-3 py-3"><StatusPill tone={STATUS[c.status].tone}>{STATUS[c.status].label}</StatusPill></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        {selected ? <ClaimPanel claim={selected} canPay={canPay} onSaved={setMsg} /> : <div className={`${ACARD} p-6 text-sm text-[#5B6675]`}>Choose a claim to review it.</div>}
      </div>
    </div>
  )
}
