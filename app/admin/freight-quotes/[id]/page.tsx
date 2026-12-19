'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Plus, X } from 'lucide-react'
import { CustomerDocumentsPanel } from '@/components/admin/CustomerDocumentsPanel'
import { AgentRatesPanel } from '@/components/admin/AgentRatesPanel'
import { RecordMailPanel } from '@/components/admin/mail/MailParts'
import { ABTN, ABTN_OUTLINE, ACARD, AINPUT, Notice, Segmented, personName } from '@/components/admin/ui'
import { adminGetFreightQuote, adminPriceFreightQuote, adminUpdateFreightQuote, apiErrorMessage } from '@/lib/api/dashboard-api'
import type { AgentRate } from '@/lib/api/admin-ops-api'
import { useExchangeRate } from '@/hooks/use-pricing'
import { StatusPill, longDate, naira, quoteStatus } from '@/components/dashboard/ui'

type Line = { label: string; amount: string }
const STEPS = [['REQUESTED', 'New'], ['RATES', 'Getting rates'], ['QUOTED', 'Quoted'], ['PAID', 'Won']] as const

const inDays = (d: number) => { const x = new Date(); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10) }
const money = (cur: 'NGN' | 'USD', n: number) => (cur === 'USD' ? `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : naira(n))

export default function AdminFreightQuoteDetailPage() {
  const { id } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const { data: q, isLoading } = useQuery({ queryKey: ['admin', 'freight-quote', id], queryFn: () => adminGetFreightQuote(id), enabled: !!id })
  const { data: fx } = useExchangeRate()
  const [currency, setCurrency] = useState<'NGN' | 'USD'>('USD')
  const [lines, setLines] = useState<Line[]>([{ label: '', amount: '' }])
  const [rate, setRate] = useState('')
  const [chosen, setChosen] = useState<AgentRate | null>(null)
  const [extraCost, setExtraCost] = useState('')
  const [validDays, setValidDays] = useState('7')
  const [transit, setTransit] = useState('')
  const [notes, setNotes] = useState('')
  const [notify, setNotify] = useState(true)
  const [adminNotes, setAdminNotes] = useState('')
  const [ok, setOk] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!q) return
    if (q.quote_lines?.length) {
      setCurrency((q.quote_currency as 'NGN' | 'USD') || 'NGN')
      setLines(q.quote_lines.map((l) => ({ label: l.label, amount: String(l.amount) })))
    } else if (q.quoted_amount) {
      setCurrency('NGN')
      setLines([{ label: `${q.mode === 'AIR' ? 'Air' : 'Sea'} freight, door to door`, amount: String(q.quoted_amount) }])
    } else {
      const kg = q.chargeable_weight_kg || q.gross_weight_kg
      setLines([
        { label: q.mode === 'AIR' ? `Air freight ${kg} kg` : `Sea freight · ${q.load_type}`, amount: '' },
        { label: 'Origin pick-up, handling and export', amount: '' },
        ...(q.include_customs ? [{ label: 'Customs clearance, Lagos (duty at cost)', amount: '' }] : []),
        { label: 'Delivery to destination', amount: '' },
      ])
    }
    if (q.exchange_rate_used) setRate(String(q.exchange_rate_used))
    setTransit(q.transit_time ?? '')
    setNotes(q.quote_notes ?? '')
    setAdminNotes(q.admin_notes ?? '')
  }, [q])

  useEffect(() => { if (!rate && fx?.ngn_per_usd) setRate(String(fx.ngn_per_usd)) }, [fx, rate])

  const total = useMemo(() => lines.reduce((s, l) => s + (parseFloat(l.amount) || 0), 0), [lines])
  const fxRate = parseFloat(rate) || 0
  const totalNgn = currency === 'USD' ? total * fxRate : total
  const costInQuoteCur = chosen && chosen.currency === currency ? chosen.total + (parseFloat(extraCost) || 0) : null
  const margin = costInQuoteCur !== null ? total - costInQuoteCur : null

  const refresh = () => { qc.invalidateQueries({ queryKey: ['admin', 'freight-quote', id] }); qc.invalidateQueries({ queryKey: ['admin', 'freight-quotes'] }) }
  const send = useMutation({
    mutationFn: () => adminPriceFreightQuote(id, {
      quote_lines: lines.filter((l) => l.label.trim() && l.amount !== '').map((l) => ({ label: l.label.trim(), amount: parseFloat(l.amount) })),
      quote_currency: currency,
      exchange_rate: currency === 'USD' ? fxRate : undefined,
      valid_until: new Date(`${inDays(parseInt(validDays, 10) || 7)}T23:59:00`).toISOString(),
      transit_time: transit.trim() || undefined,
      quote_notes: notes.trim() || undefined,
      notify,
      ...(chosen ? { selected_rate_id: chosen.id, cost_amount: chosen.total + (parseFloat(extraCost) || 0), cost_currency: chosen.currency } : {}),
    }),
    onSuccess: () => { setErr(''); setOk(notify ? 'Quote sent. The customer has been emailed.' : 'Quote saved.'); refresh() },
    onError: (e) => { setOk(''); setErr(apiErrorMessage(e)) },
  })
  const update = useMutation({
    mutationFn: (p: Parameters<typeof adminUpdateFreightQuote>[1]) => adminUpdateFreightQuote(id, p),
    onSuccess: () => { setErr(''); setOk('Saved.'); refresh() },
    onError: (e) => { setOk(''); setErr(apiErrorMessage(e)) },
  })

  if (isLoading || !q) return <div className="p-6 text-sm text-[#5B6675]">Loading…</div>

  const s = quoteStatus(q.status)
  const canPrice = ['REQUESTED', 'QUOTED', 'EXPIRED'].includes(q.status)
  const stepIndex = q.status === 'PAID' ? 3 : ['QUOTED', 'ACCEPTED', 'EXPIRED'].includes(q.status) ? 2 : q.selected_rate_id || chosen ? 1 : 0
  const details: [string, string][] = [
    ['Pick-up', q.origin_address], ['Delivery', q.destination_address],
    q.containers ? ['Containers', `${q.containers} × ${q.load_type}`] : ['Pieces', String(q.pieces)],
    ['Actual weight', `${q.gross_weight_kg} kg`], ['Volume', q.volume_cbm ? `${q.volume_cbm} cbm` : '—'], ['Chargeable weight', q.chargeable_weight_kg ? `${q.chargeable_weight_kg} kg` : '—'],
    ['Size per piece', q.piece_length_cm ? `${q.piece_length_cm} × ${q.piece_width_cm} × ${q.piece_height_cm} cm` : '—'],
    ['Cargo', q.cargo_type], ['Customs and delivery', q.include_customs ? 'Requested' : 'Not needed'], ['Commodity', q.description || '—'],
    ['Customer', `${personName(q.user)} · ${q.user?.email ?? ''}`], ['Phone', q.contact_phone || q.user?.phone_number || '—'],
  ]

  return (
    <div className="p-4 lg:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Link href="/admin/freight-quotes" aria-label="Back to freight RFQs" className="mt-1 rounded-lg border border-[#E6E8EE] bg-white p-2 hover:border-[#3D47F2]"><ArrowLeft size={16} /></Link>
          <div>
            <h1 className="flex flex-wrap items-center gap-2 text-2xl font-extrabold text-[#14202E]">{q.reference} · {q.origin_address.split(',').slice(-2, -1)[0]?.trim() || 'Origin'} to {q.destination_address.split(',').slice(-2, -1)[0]?.trim() || 'destination'} <StatusPill tone={s.tone}>{s.label}</StatusPill></h1>
            <p className="text-sm text-[#5B6675]">{personName(q.user)} · {q.mode === 'AIR' ? 'air freight' : `sea freight, ${q.load_type}`} · received {longDate(q.created_at)}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {['QUOTED', 'ACCEPTED'].includes(q.status) && <button type="button" className={ABTN_OUTLINE} onClick={() => { if (window.confirm('Mark as paid outside the wallet (bank transfer)? Check the money has arrived first.')) update.mutate({ status: 'PAID' }) }}>Mark paid (transfer)</button>}
          {['REQUESTED', 'QUOTED', 'ACCEPTED', 'EXPIRED'].includes(q.status) && <button type="button" className={ABTN_OUTLINE} onClick={() => { if (window.confirm('Mark this RFQ as lost and cancel it?')) update.mutate({ status: 'CANCELLED' }) }}>Mark as lost</button>}
        </div>
      </div>

      <ol className={`${ACARD} mb-5 grid grid-cols-4 gap-2 p-4 text-sm`}>
        {STEPS.map(([key, label], i) => (
          <li key={key} className="flex items-center gap-2">
            <span className={`flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-bold ${i < stepIndex ? 'border-[#3D47F2] bg-[#3D47F2] text-white' : i === stepIndex ? 'border-[#3D47F2] text-[#3D47F2]' : 'border-[#CBD0DB] text-[#CBD0DB]'}`}>{i < stepIndex ? '✓' : ''}</span>
            <span className={i <= stepIndex ? 'font-semibold text-[#14202E]' : 'text-[#8A94A6]'}>{label}</span>
          </li>
        ))}
      </ol>

      {ok && <Notice kind="ok">{ok}</Notice>}
      {err && <Notice kind="error">{err}</Notice>}

      <section className={`${ACARD} mb-5 p-5`}>
        <h2 className="font-bold text-[#14202E]">Request</h2>
        <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {details.map(([k, v]) => <div key={k}><dt className="text-[#5B6675]">{k}</dt><dd className="font-semibold text-[#14202E] break-words">{v}</dd></div>)}
        </dl>
      </section>

      <div className="mb-5">
        <AgentRatesPanel quoteId={q.id} mode={q.mode} selectedId={chosen?.id ?? q.selected_rate_id ?? null} onSelect={setChosen} />
        <div className="mt-5"><RecordMailPanel freightQuoteId={q.id} customerEmail={q.user?.email} subject={`${q.reference}: your freight quote`} /></div>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[1.1fr_1fr]">
        <section className={`${ACARD} p-5`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold text-[#14202E]">Quote to customer</h2>
            {canPrice && <Segmented value={currency} onChange={setCurrency} options={[['USD', 'USD'], ['NGN', 'NGN']]} />}
          </div>
          {canPrice ? (
            <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); setErr(''); if (total <= 0) { setErr('Add at least one line with an amount'); return } if (currency === 'USD' && fxRate <= 0) { setErr('Enter the exchange rate'); return } send.mutate() }}>
              {lines.map((l, i) => (
                <div key={i} className="grid grid-cols-[1fr_130px_36px] gap-2">
                  <input aria-label={`Line ${i + 1} description`} className={AINPUT} value={l.label} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} placeholder="What it covers" />
                  <input aria-label={`Line ${i + 1} amount`} type="number" step="any" className={`${AINPUT} text-right`} value={l.amount} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x)))} placeholder="0.00" />
                  <button type="button" aria-label="Remove line" onClick={() => setLines(lines.filter((_, j) => j !== i))} className="flex items-center justify-center rounded-lg border border-[#E6E8EE] text-[#8A94A6] hover:text-[#B42318]"><X size={15} /></button>
                </div>
              ))}
              <button type="button" className={ABTN_OUTLINE} onClick={() => setLines([...lines, { label: '', amount: '' }])}><Plus size={15} /> Add line</button>

              <div className="space-y-1.5 rounded-xl bg-[#F8F9FC] p-4 text-sm">
                {chosen && (
                  <>
                    <p className="flex justify-between"><span className="text-[#5B6675]">Our cost ({chosen.agent?.company}{extraCost ? ' + local' : ''})</span><b>{chosen.currency === currency ? money(currency, costInQuoteCur ?? 0) : `${chosen.currency} ${chosen.total.toLocaleString()}`}</b></p>
                    <label className="flex items-center justify-between gap-3"><span className="text-[#5B6675]">Local costs in {chosen.currency} (optional)</span><input type="number" step="any" className={`${AINPUT} h-8 w-28 text-right`} value={extraCost} onChange={(e) => setExtraCost(e.target.value)} /></label>
                    {margin !== null && <p className="flex justify-between"><span className="text-[#5B6675]">Margin</span><b className={margin >= 0 ? 'text-[#1E7A43]' : 'text-[#B42318]'}>{money(currency, margin)}{total > 0 ? ` · ${((margin / total) * 100).toFixed(1)}%` : ''}</b></p>}
                    {chosen.currency !== currency && <p className="text-xs text-[#B4470C]">The chosen rate is in {chosen.currency}; switch the quote to {chosen.currency} to see the margin.</p>}
                  </>
                )}
                <p className="flex items-end justify-between pt-1"><span className="font-bold text-[#14202E]">Quote total</span><b className="text-2xl text-[#3D47F2]">{money(currency, total)}</b></p>
                {currency === 'USD' && (
                  <div className="flex items-center justify-end gap-2 text-xs text-[#5B6675]">
                    ≈ {naira(totalNgn)} at ₦<input aria-label="Naira per dollar" type="number" step="any" className={`${AINPUT} h-7 w-20 px-2 text-right text-xs`} value={rate} onChange={(e) => setRate(e.target.value)} /> per $1. The customer pays in naira.
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="grid gap-1 text-sm font-semibold text-[#14202E]">Valid for
                  <select className={AINPUT} value={validDays} onChange={(e) => setValidDays(e.target.value)}>{['3', '7', '14', '30'].map((d) => <option key={d} value={d}>{d} days</option>)}</select>
                </label>
                <label className="grid gap-1 text-sm font-semibold text-[#14202E]">Transit shown<input className={AINPUT} value={transit} onChange={(e) => setTransit(e.target.value)} placeholder="5–7 days" /></label>
              </div>
              <label className="grid gap-1 text-sm font-semibold text-[#14202E]">Notes for the customer<textarea rows={4} className={`${AINPUT} h-auto py-2`} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Included: freight, origin charges, clearing and delivery. Not included: import duty and VAT (charged at cost), storage beyond 3 days." /></label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Email the quote to {q.user?.email}</label>
              <button type="submit" disabled={send.isPending} className={`${ABTN} w-full`}>{send.isPending ? 'Saving…' : q.quoted_amount ? 'Update and send quote' : 'Send quote'}</button>
            </form>
          ) : (
            <div className="mt-3 space-y-1 text-sm">
              {(q.quote_lines ?? []).map((l, i) => <p key={i} className="flex justify-between"><span>{l.label}</span><b>{money((q.quote_currency as 'NGN' | 'USD') || 'NGN', l.amount)}</b></p>)}
              <p className="flex justify-between border-t border-[#EEF0F5] pt-2"><span className="font-bold">Total payable</span><b className="text-[#3D47F2]">{naira(q.quoted_amount)}</b></p>
              <p className="text-[#5B6675]">{s.label}{q.paid_at ? ` ${longDate(q.paid_at)}` : ''}. A {s.label.toLowerCase()} quote can&apos;t be re-priced.</p>
            </div>
          )}
        </section>

        <div className="space-y-5">
          <section className={`${ACARD} p-5`}>
            <h2 className="font-bold text-[#14202E]">Internal notes</h2>
            <p className="text-xs text-[#5B6675]">Agent rates, carrier and anything the team should know. Never shown to the customer.</p>
            <textarea rows={4} className={`${AINPUT} mt-2 h-auto py-2`} value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)} />
            <button type="button" className={`${ABTN_OUTLINE} mt-2`} onClick={() => update.mutate({ admin_notes: adminNotes })}>Save notes</button>
          </section>
          <CustomerDocumentsPanel freightQuoteId={q.id} />
        </div>
      </div>
    </div>
  )
}
