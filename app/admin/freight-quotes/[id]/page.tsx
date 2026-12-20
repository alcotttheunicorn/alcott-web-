'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, FileText, Loader2, Plus, X } from 'lucide-react'
import { CustomerDocumentsPanel } from '@/components/admin/CustomerDocumentsPanel'
import { AgentRatesPanel } from '@/components/admin/AgentRatesPanel'
import { RecordMailPanel } from '@/components/admin/mail/MailParts'
import { ABTN, ABTN_OUTLINE, ACARD, AINPUT, Chip, Notice, Segmented } from '@/components/admin/ui'
import { adminPriceFreightQuote, adminUpdateFreightQuote, apiErrorMessage } from '@/lib/api/dashboard-api'
import type { AgentRate } from '@/lib/api/admin-ops-api'
import { STAGE, place, rfqApi, rfqRef, type RfqDetail } from '@/lib/api/rfq-api'
import { useExchangeRate } from '@/hooks/use-pricing'
import { naira } from '@/components/dashboard/ui'

type Line = { label: string; amount: string }
const STEPS = [['NEW', 'New'], ['GETTING_RATES', 'Getting rates'], ['QUOTED', 'Quoted'], ['WON', 'Won']] as const
const LOST_REASONS = ['Price · went with another forwarder', 'Transit time too long', 'Customer cancelled the shipment', 'No reply after quote', 'We could not handle the cargo']

const inDays = (d: number) => { const x = new Date(); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10) }
const money = (cur: 'NGN' | 'USD', n: number) => (cur === 'USD' ? `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : naira(n))
const when = (iso?: string | null) => (iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—')
const shortWhen = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const city = (a: string) => { const parts = a.split(',').map((s) => s.trim()).filter(Boolean); return parts.length > 1 ? parts[parts.length - 2] : parts[0] || a }

export default function RfqDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const qc = useQueryClient()
  const { data: q, isLoading, isError, error } = useQuery({ queryKey: ['admin', 'rfq', id], queryFn: () => rfqApi.get(id), enabled: !!id })
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [losing, setLosing] = useState(false)
  const [chosen, setChosen] = useState<AgentRate | null>(null)

  const refresh = () => { qc.invalidateQueries({ queryKey: ['admin', 'rfq', id] }); qc.invalidateQueries({ queryKey: ['admin', 'rfqs'] }); qc.invalidateQueries({ queryKey: ['admin', 'quote-rates', id] }) }
  const update = useMutation({
    mutationFn: (p: Record<string, unknown>) => rfqApi.update(id, p),
    onSuccess: () => { setNotice({ kind: 'ok', text: 'Saved.' }); refresh() },
    onError: (e) => setNotice({ kind: 'error', text: apiErrorMessage(e) }),
  })
  const order = useMutation({
    mutationFn: () => rfqApi.toOrder(id),
    onSuccess: (r) => { refresh(); router.push(`/admin/orders/${r.order.id}`) },
    onError: (e) => setNotice({ kind: 'error', text: apiErrorMessage(e) }),
  })

  if (isLoading) return <div className="p-6"><Loader2 className="h-5 w-5 animate-spin text-[#5B6675]" /></div>
  if (isError || !q) return <div className="p-6"><Notice kind="error">{apiErrorMessage(error)}</Notice></div>

  const [label, tone] = STAGE[q.stage]
  const stepIndex = q.stage === 'WON' ? 3 : q.stage === 'QUOTED' ? 2 : q.stage === 'GETTING_RATES' ? 1 : q.stage === 'NEW' ? 0 : q.quoted_at ? 2 : 1
  const open = ['REQUESTED', 'QUOTED', 'EXPIRED', 'ACCEPTED'].includes(q.status)

  return (
    <div className="p-4 lg:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <Link href="/admin/freight-quotes" aria-label="Back to freight RFQs" className="mt-0.5 flex h-10 w-10 flex-none items-center justify-center rounded-[10px] border border-[#D5D9E2] bg-white hover:bg-[#F7F8FB]"><ArrowLeft className="h-4 w-4" /></Link>
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-center gap-2.5 text-[22px] font-bold text-[#14202E]">{rfqRef(q)} · {city(q.origin_address)} to {city(q.destination_address)} <Chip tone={tone}>{label}</Chip></h1>
            <p className="mt-0.5 text-sm text-[#5B6675]">{q.customer} · {q.mode === 'AIR' ? 'air freight' : `sea freight${q.load_type ? `, ${q.load_type}` : ''}`} · received {when(q.created_at)}{q.lost_reason ? ` · lost: ${q.lost_reason}` : ''}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {['DECLINED', 'CANCELLED', 'EXPIRED'].includes(q.status) && <button type="button" className={ABTN_OUTLINE} onClick={() => update.mutate({ reopen: true })}>Reopen</button>}
          {['QUOTED', 'ACCEPTED'].includes(q.status) && <button type="button" className={ABTN_OUTLINE} onClick={() => { if (window.confirm('Mark as paid by bank transfer? Check the money has arrived first.')) adminUpdateFreightQuote(id, { status: 'PAID' }).then(refresh, (e) => setNotice({ kind: 'error', text: apiErrorMessage(e) })) }}>Mark paid (transfer)</button>}
          {open && <button type="button" className={ABTN_OUTLINE} onClick={() => setLosing(true)}>Mark as lost</button>}
          {q.order ? (
            <Link href={`/admin/orders/${q.order.id}`} className={ABTN}>Order {q.order.tracking_id}</Link>
          ) : (
            <button type="button" className={ABTN} disabled={order.isPending || !['QUOTED', 'ACCEPTED', 'PAID', 'EXPIRED'].includes(q.status)} title={q.quoted_at ? 'Make the order with its own Alcott AWB' : 'Send a quote first'} onClick={() => { if (window.confirm(`Make the order for ${rfqRef(q)}? It gets its own Alcott AWB and shows in Orders and the customer's account.`)) order.mutate() }}>
              {order.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Convert to order
            </button>
          )}
        </div>
      </div>

      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}

      <ol className={`${ACARD} mb-5 flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 text-sm`}>
        {STEPS.map(([key, text], i) => (
          <li key={key} className="flex items-center gap-2.5">
            <span className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${i < stepIndex ? 'border-[#3D47F2] bg-[#3D47F2] text-white' : i === stepIndex ? 'border-[#3D47F2]' : 'border-[#CBD0DB]'}`}>
              {i < stepIndex ? <Check className="h-3.5 w-3.5" /> : i === stepIndex ? <span className="h-2 w-2 rounded-full bg-[#3D47F2]" /> : null}
            </span>
            <span className={i <= stepIndex ? 'font-semibold text-[#14202E]' : 'text-[#98A2B3]'}>{text}</span>
            {i < STEPS.length - 1 && <span className="ml-3 hidden h-px w-14 bg-[#E6E8EE] sm:block" />}
          </li>
        ))}
      </ol>

      <RequestCard q={q} onSave={(p) => update.mutate(p)} saving={update.isPending} />

      <div className="mt-5">
        <AgentRatesPanel quoteId={q.id} mode={q.mode} selectedId={chosen?.id ?? q.selected_rate_id ?? null} onSelect={setChosen} />
      </div>

      <QuoteBuilder q={q} chosen={chosen} onDone={(text, kind = 'ok') => { setNotice({ kind, text }); if (kind === 'ok') refresh() }} />

      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[1fr_1fr]">
        <section className={`${ACARD} overflow-hidden`}>
          <div className="flex items-center justify-between border-b border-[#E6E8EE] px-5 py-4">
            <h2 className="text-[17px] font-semibold text-[#14202E]">Emails on this RFQ</h2>
            <span className="text-xs text-[#5B6675]">Customer and agent replies thread in automatically</span>
          </div>
          <ul className="grid gap-x-6 sm:grid-cols-2">
            {q.timeline.map((t, i) => (
              <li key={i} className="flex gap-3 border-b border-[#EEF0F5] px-5 py-3">
                <span className={`mt-1.5 h-2 w-2 flex-none rounded-full ${t.kind === 'REQUEST' ? 'bg-[#3D47F2]' : t.kind === 'AGENT_REPLY' ? 'bg-[#1E7A43]' : t.kind === 'WON' ? 'bg-[#1E7A43]' : 'bg-[#F0782B]'}`} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#14202E]">{t.text}</p>
                  <p className="truncate text-xs text-[#5B6675]">{t.detail ? `${t.detail} · ` : ''}{shortWhen(t.at)}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="p-4"><RecordMailPanel freightQuoteId={q.id} customerEmail={q.customer_contact.email ?? undefined} subject={`${rfqRef(q)}: your freight quote`} /></div>
        </section>
        <div className="space-y-5">
          <InternalNotes q={q} onSaved={refresh} />
          {q.customer_contact.has_account && <CustomerDocumentsPanel freightQuoteId={q.id} />}
        </div>
      </div>

      {losing && (
        <LostDialog onClose={() => setLosing(false)} onSave={(reason) => { setLosing(false); update.mutate({ lost: true, lost_reason: reason }) }} />
      )}
    </div>
  )
}

function RequestCard({ q, onSave, saving }: { q: RfqDetail; onSave: (p: Record<string, unknown>) => void; saving: boolean }) {
  const staff = useQuery({ queryKey: ['admin', 'rfqs', 'staff'], queryFn: rfqApi.staff })
  const [jobRef, setJobRef] = useState(q.job_ref || '')
  const [link, setLink] = useState('')
  const c = q.customer_contact
  const details: [string, string][] = [
    ['Pick-up', q.origin_address],
    ['Delivery', q.destination_address],
    ['Incoterm', q.incoterm || '—'],
    ['Ready date', q.ready_date ? new Date(q.ready_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'],
    ['Commodity', q.description || '—'],
    q.containers ? ['Containers', `${q.containers} × ${q.load_type}`] : ['Pieces', `${q.pieces}${q.load_type ? ` · ${q.load_type}` : ''}`],
    ['Actual weight', `${q.gross_weight_kg} kg`],
    ['Volume', q.volume_cbm ? `${q.volume_cbm} cbm` : '—'],
    ['Chargeable weight', q.chargeable_weight_kg ? `${q.chargeable_weight_kg} kg` : '—'],
    ['Dangerous goods', q.dangerous_goods || q.cargo_type === 'dangerous-goods' ? 'Yes' : 'No'],
    ['Insurance', q.insurance_requested ? 'Requested' : 'Not requested'],
    ['Customs and delivery', q.include_customs ? 'Requested' : 'Not needed'],
  ]
  const source = q.source === 'EMAIL' ? 'From an email' : q.source === 'ADMIN' ? 'Entered by the team' : q.source === 'APP' ? 'From the app' : 'From the website freight form'

  return (
    <section className={`${ACARD} p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[17px] font-semibold text-[#14202E]">Request</h2>
        <span className="text-xs text-[#5B6675]">{source}</span>
      </div>
      <dl className="mt-4 grid gap-x-6 gap-y-3.5 text-sm sm:grid-cols-2 lg:grid-cols-4">
        {details.map(([k, v]) => <div key={k}><dt className="text-xs text-[#5B6675]">{k}</dt><dd className="mt-0.5 break-words text-[#14202E]">{v}</dd></div>)}
      </dl>
      {(q.documents ?? []).length > 0 && (
        <div className="mt-4">
          <p className="text-xs text-[#5B6675]">Files</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {(q.documents ?? []).map((d) => (
              <a key={d.id} href={d.file_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E8EE] px-2.5 py-1.5 text-sm text-[#14202E] hover:border-[#3D47F2]"><FileText className="h-4 w-4 text-[#3D47F2]" /> {d.title || 'Document'}</a>
            ))}
          </div>
        </div>
      )}
      <div className="mt-5 grid gap-4 border-t border-[#EEF0F5] pt-4 text-sm lg:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <p className="text-xs text-[#5B6675]">Customer</p>
          <p className="mt-0.5 font-semibold text-[#14202E]">{q.customer}</p>
          <p className="text-[#475467]">{[c.name, c.email, c.phone].filter(Boolean).join(' · ') || '—'}</p>
          {!c.has_account && (
            <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (link.trim()) onSave({ link_account_email: link.trim() }) }}>
              <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Their Alcott account email" aria-label="Link to an Alcott account" className={AINPUT} />
              <button type="submit" className={ABTN_OUTLINE} disabled={saving || !link.trim()}>Link</button>
            </form>
          )}
          {!c.has_account && <p className="mt-1 text-xs text-[#5B6675]">No Alcott account yet. Link one to make the order.</p>}
        </div>
        <label className="block">
          <span className="text-xs text-[#5B6675]">Owner</span>
          <select value={q.owner_id || ''} onChange={(e) => onSave({ owner_id: e.target.value || null })} className={`${AINPUT} mt-1`}>
            <option value="">No owner</option>
            {(staff.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <form className="block" onSubmit={(e) => { e.preventDefault(); onSave({ job_ref: jobRef }) }}>
          <span className="text-xs text-[#5B6675]">Job number</span>
          <div className="mt-1 flex gap-2">
            <input value={jobRef} onChange={(e) => setJobRef(e.target.value.toUpperCase())} placeholder="AL3236" aria-label="Job number" className={AINPUT} />
            <button type="submit" className={ABTN_OUTLINE} disabled={saving || jobRef === (q.job_ref || '')}>Save</button>
          </div>
        </form>
      </div>
    </section>
  )
}

function startingQuote(q: RfqDetail): { currency: 'NGN' | 'USD'; lines: Line[]; body: string } {
  let currency: 'NGN' | 'USD' = 'USD'
  let lines: Line[]
  if (q.quote_lines?.length) {
    currency = (q.quote_currency as 'NGN' | 'USD') || 'NGN'
    lines = q.quote_lines.map((l) => ({ label: l.label, amount: String(l.amount) }))
  } else if (q.quoted_amount) {
    currency = 'NGN'
    lines = [{ label: `${q.mode === 'AIR' ? 'Air' : 'Sea'} freight, door to door`, amount: String(q.quoted_amount) }]
  } else {
    const kg = q.chargeable_weight_kg || q.gross_weight_kg
    lines = [
      { label: q.mode === 'AIR' ? `Air freight ${kg} kg (${place(q.origin_address)} to ${place(q.destination_address)})` : `Sea freight${q.load_type ? ` · ${q.load_type}` : ''}`, amount: '' },
      { label: 'Origin charges and export', amount: '' },
      ...(q.include_customs ? [{ label: 'Customs clearance, Lagos (duty at cost)', amount: '' }] : []),
      { label: 'Delivery to destination', amount: '' },
    ]
  }
  const what = q.containers ? `${q.containers} × ${q.load_type}` : `${q.pieces} ${q.pieces === 1 ? 'piece' : 'pieces'}${q.chargeable_weight_kg ? ` (${q.chargeable_weight_kg} kg chargeable)` : ` (${q.gross_weight_kg} kg)`}`
  const body = `Dear ${q.customer_contact.name?.split(' ')[0] || 'team'},\n\nThank you for your request. Please find our quote for ${what} from ${city(q.origin_address)} to ${city(q.destination_address)} below. The rate is valid for 7 days.\n\nKind regards,\nAlcott Courier & Logistics`
  return { currency, lines, body }
}

function QuoteBuilder({ q, chosen, onDone }: { q: RfqDetail; chosen: AgentRate | null; onDone: (text: string, kind?: 'ok' | 'error') => void }) {
  const { data: fx } = useExchangeRate()
  const ref = rfqRef(q)
  const [init] = useState(() => startingQuote(q))
  const [currency, setCurrency] = useState<'NGN' | 'USD'>(init.currency)
  const [lines, setLines] = useState<Line[]>(init.lines)
  const [rate, setRate] = useState(q.exchange_rate_used ? String(q.exchange_rate_used) : '')
  const [localCost, setLocalCost] = useState('')
  const [validDays, setValidDays] = useState('7')
  const [transit, setTransit] = useState(q.transit_time ?? '')
  const [to, setTo] = useState(q.customer_contact.email || '')
  const [cc, setCc] = useState('info@alcott.com.ng')
  const [subject, setSubject] = useState(`Quote ${ref} · ${q.mode === 'AIR' ? 'air' : 'sea'} freight ${city(q.origin_address)} to ${city(q.destination_address)}`)
  const [body, setBody] = useState(init.body)
  const canPrice = ['REQUESTED', 'QUOTED', 'EXPIRED'].includes(q.status)
  const selected = chosen ?? q.agents.flatMap((a) => a.rates).find((r) => r.id === q.selected_rate_id) ?? null

  useEffect(() => { if (!rate && fx?.ngn_per_usd) setRate(String(fx.ngn_per_usd)) }, [fx, rate])
  useEffect(() => { setBody((b) => b.replace(/valid for \d+ days/, `valid for ${validDays} days`)) }, [validDays])
  useEffect(() => {
    if (!selected || !canPrice) return
    if (selected.transit_time && !transit) setTransit(selected.transit_time)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id])

  const total = useMemo(() => lines.reduce((s, l) => s + (parseFloat(l.amount) || 0), 0), [lines])
  const fxRate = parseFloat(rate) || 0
  const cost = selected && selected.currency === currency ? selected.total + (parseFloat(localCost) || 0) : null
  const margin = cost !== null ? total - cost : null

  const send = useMutation({
    mutationFn: (email: boolean) => adminPriceFreightQuote(q.id, {
      quote_lines: lines.filter((l) => l.label.trim() && l.amount !== '').map((l) => ({ label: l.label.trim(), amount: parseFloat(l.amount) })),
      quote_currency: currency,
      exchange_rate: currency === 'USD' ? fxRate : undefined,
      valid_until: new Date(`${inDays(parseInt(validDays, 10) || 7)}T23:59:00`).toISOString(),
      transit_time: transit.trim() || undefined,
      notify: email,
      ...(email ? { email: { to, cc, subject, body } } : {}),
      ...(selected ? { selected_rate_id: selected.id, cost_amount: selected.total + (parseFloat(localCost) || 0), cost_currency: selected.currency } : {}),
    }),
    onSuccess: (_d, email) => onDone(email ? `Quote sent to ${to}.` : 'Quote saved without emailing.'),
    onError: (e) => onDone(apiErrorMessage(e), 'error'),
  })
  const check = () => {
    if (total <= 0) { onDone('Add at least one line with an amount', 'error'); return false }
    if (currency === 'USD' && fxRate <= 0) { onDone('Enter the exchange rate', 'error'); return false }
    return true
  }

  if (!canPrice) {
    return (
      <section className={`${ACARD} mt-5 p-5`}>
        <h2 className="text-[17px] font-semibold text-[#14202E]">Quote to customer</h2>
        <div className="mt-3 max-w-lg space-y-1.5 text-sm">
          {(q.quote_lines ?? []).map((l, i) => <p key={i} className="flex justify-between gap-4"><span>{l.label}</span><b>{money((q.quote_currency as 'NGN' | 'USD') || 'NGN', l.amount)}</b></p>)}
          <p className="flex justify-between border-t border-[#EEF0F5] pt-2"><span className="font-semibold">Total payable</span><b className="text-[#3D47F2]">{q.quoted_amount ? naira(q.quoted_amount) : '—'}</b></p>
          <p className="text-[#5B6675]">Sent {when(q.quoted_at)}{q.paid_at ? ` · paid ${when(q.paid_at)}` : ''}</p>
        </div>
      </section>
    )
  }

  return (
    <div className="mt-5 grid items-start gap-5 xl:grid-cols-2">
      <section className={`${ACARD} p-5`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[17px] font-semibold text-[#14202E]">Quote to customer</h2>
          <Segmented value={currency} onChange={setCurrency} options={[['USD', 'USD'], ['NGN', 'NGN']]} />
        </div>
        <div className="mt-4 space-y-2.5">
          {lines.map((l, i) => (
            <div key={i} className="grid grid-cols-[1fr_120px_36px] gap-2">
              <input aria-label={`Line ${i + 1}`} className={AINPUT} value={l.label} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} placeholder="What it covers" />
              <input aria-label={`Line ${i + 1} amount`} inputMode="decimal" className={`${AINPUT} text-right`} value={l.amount} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x)))} placeholder="0.00" />
              <button type="button" aria-label="Remove line" onClick={() => setLines(lines.filter((_, j) => j !== i))} className="flex items-center justify-center rounded-[10px] border border-[#E6E8EE] text-[#98A2B3] hover:text-[#B42318]"><X className="h-4 w-4" /></button>
            </div>
          ))}
          <button type="button" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3D47F2]" onClick={() => setLines([...lines, { label: '', amount: '' }])}><Plus className="h-4 w-4" /> Add line</button>
        </div>
        <div className="mt-4 space-y-1.5 border-t border-[#EEF0F5] pt-4 text-sm">
          {selected && (
            <>
              <p className="flex justify-between"><span className="text-[#5B6675]">Our cost ({selected.agent?.company}{localCost ? ' + local' : ''})</span><b>{cost !== null ? money(currency, cost) : `${selected.currency} ${selected.total.toLocaleString()}`}</b></p>
              <label className="flex items-center justify-between gap-3"><span className="text-[#5B6675]">Local costs in {selected.currency}</span><input inputMode="decimal" className="h-8 rounded-[8px] border border-[#D5D9E2] bg-white px-2 text-right text-sm outline-none focus:border-[#3D47F2] w-28" value={localCost} onChange={(e) => setLocalCost(e.target.value)} /></label>
              {margin !== null && <p className="flex justify-between"><span className="text-[#5B6675]">Margin</span><b className={margin >= 0 ? 'text-[#1E7A43]' : 'text-[#B42318]'}>{money(currency, margin)}{total > 0 ? ` · ${((margin / total) * 100).toFixed(1)}%` : ''}</b></p>}
              {selected.currency !== currency && <p className="text-xs text-[#B4470C]">The chosen rate is in {selected.currency}. Switch the quote to {selected.currency} to see the margin.</p>}
            </>
          )}
          {!selected && <p className="text-xs text-[#5B6675]">Choose an agent rate above to see your cost and margin.</p>}
          <p className="flex items-end justify-between pt-1"><span className="font-semibold text-[#14202E]">Quote total</span><b className="text-2xl text-[#3D47F2]">{money(currency, total)}</b></p>
          {currency === 'USD' && (
            <p className="flex items-center justify-end gap-1.5 text-xs text-[#5B6675]">≈ {naira(total * fxRate)} at ₦<input aria-label="Naira per dollar" inputMode="decimal" className="h-8 rounded-[8px] border border-[#D5D9E2] bg-white px-2 text-right text-sm outline-none focus:border-[#3D47F2] h-7 w-20 text-xs" value={rate} onChange={(e) => setRate(e.target.value)} /> per $1</p>
          )}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="text-sm"><span className="mb-1 block text-xs text-[#5B6675]">Valid for</span><select className={AINPUT} value={validDays} onChange={(e) => setValidDays(e.target.value)}>{['3', '7', '14', '30'].map((d) => <option key={d} value={d}>{d} days</option>)}</select></label>
          <label className="text-sm"><span className="mb-1 block text-xs text-[#5B6675]">Transit shown</span><input className={AINPUT} value={transit} onChange={(e) => setTransit(e.target.value)} placeholder="5–7 days" /></label>
        </div>
      </section>

      <section className={`${ACARD} p-5`}>
        <h2 className="text-[17px] font-semibold text-[#14202E]">Email the quote</h2>
        <div className="mt-4 space-y-3 text-sm">
          <label className="grid grid-cols-[64px_1fr] items-center gap-2"><span className="text-[#5B6675]">To</span><input className={AINPUT} value={to} onChange={(e) => setTo(e.target.value)} placeholder="customer@company.com" /></label>
          <label className="grid grid-cols-[64px_1fr] items-center gap-2"><span className="text-[#5B6675]">Cc</span><input className={AINPUT} value={cc} onChange={(e) => setCc(e.target.value)} /></label>
          <label className="grid grid-cols-[64px_1fr] items-center gap-2"><span className="text-[#5B6675]">Subject</span><input className={AINPUT} value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
          <textarea aria-label="Message" rows={7} className={`${AINPUT} h-auto py-2.5 leading-relaxed`} value={body} onChange={(e) => setBody(e.target.value)} />
          <div className="flex items-center gap-2.5 rounded-xl border border-[#E6E8EE] px-3 py-2.5">
            <FileText className="h-5 w-5 text-[#B42318]" />
            <div><p className="font-semibold text-[#14202E]">Quote lines and total</p><p className="text-xs text-[#5B6675]">added under your message, from the lines on the left</p></div>
          </div>
          {!to && <p className="text-xs text-[#B4470C]">Add the customer&apos;s email to send.</p>}
          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button type="button" className={ABTN_OUTLINE} disabled={send.isPending} onClick={() => check() && send.mutate(false)}>Save without emailing</button>
            <button type="button" className={ABTN} disabled={send.isPending || !to.trim()} onClick={() => check() && send.mutate(true)}>{send.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Send quote</button>
          </div>
        </div>
      </section>
    </div>
  )
}

function InternalNotes({ q, onSaved }: { q: RfqDetail; onSaved: () => void }) {
  const [notes, setNotes] = useState(q.admin_notes ?? '')
  const save = useMutation({ mutationFn: () => adminUpdateFreightQuote(q.id, { admin_notes: notes }), onSuccess: onSaved })
  return (
    <section className={`${ACARD} p-5`}>
      <h2 className="text-[17px] font-semibold text-[#14202E]">Internal notes</h2>
      <p className="text-xs text-[#5B6675]">Carrier, agent terms and anything the team should know. Never shown to the customer.</p>
      <textarea aria-label="Internal notes" rows={4} className={`${AINPUT} mt-2 h-auto py-2`} value={notes} onChange={(e) => setNotes(e.target.value)} />
      <button type="button" className={`${ABTN_OUTLINE} mt-2`} disabled={save.isPending || notes === (q.admin_notes ?? '')} onClick={() => save.mutate()}>{save.isSuccess && notes === (q.admin_notes ?? '') ? 'Saved' : 'Save notes'}</button>
    </section>
  )
}

function LostDialog({ onClose, onSave }: { onClose: () => void; onSave: (reason: string) => void }) {
  const [reason, setReason] = useState(LOST_REASONS[0])
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14202E]/40 p-4" role="dialog" aria-modal="true" aria-labelledby="lost-title">
      <form onSubmit={(e) => { e.preventDefault(); onSave(reason) }} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h2 id="lost-title" className="text-lg font-semibold text-[#14202E]">Why was it lost?</h2>
        <p className="mt-1 text-sm text-[#5B6675]">Shown in the RFQ list and used in reports.</p>
        <input list="lost-reasons" value={reason} onChange={(e) => setReason(e.target.value)} className={`${AINPUT} mt-4`} aria-label="Reason" />
        <datalist id="lost-reasons">{LOST_REASONS.map((r) => <option key={r} value={r} />)}</datalist>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={ABTN_OUTLINE}>Cancel</button>
          <button type="submit" className={ABTN} disabled={!reason.trim()}>Mark as lost</button>
        </div>
      </form>
    </div>
  )
}
