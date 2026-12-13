'use client'

import Link from 'next/link'
import { Suspense, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { ArrowLeft, CheckCircle2, Download } from 'lucide-react'
import { UserAppLayout } from '@/components/layout/UserAppLayout'
import { useDocuments, useFreightQuote, usePayFreightQuote, useRespondToFreightQuote } from '@/hooks/use-dashboard'
import { useWalletBalance } from '@/hooks/use-wallet'
import { apiErrorMessage, DOCUMENT_TYPE_LABELS } from '@/lib/api/dashboard-api'
import { CARD, StatusPill, longDate, naira, quoteStatus } from '@/components/dashboard/ui'

const CARGO: Record<string, string> = { general: 'General', 'dangerous-goods': 'Dangerous goods (DG)', perishable: 'Perishable', vehicles: 'Vehicles', machinery: 'Machinery' }

function QuoteDetail() {
  const { id } = useParams<{ id: string }>()
  const params = useSearchParams()
  const { data: q, isLoading, isError } = useFreightQuote(id)
  const { data: balance } = useWalletBalance()
  const { data: docs = [] } = useDocuments()
  const respond = useRespondToFreightQuote()
  const pay = usePayFreightQuote()
  const [error, setError] = useState('')
  const [done, setDone] = useState('')

  if (isLoading) return <p className="p-8 text-center text-[#5B6675]">Loading…</p>
  if (isError || !q) return <p className="p-8 text-center text-[#5B6675]">Quote not found.</p>

  const s = quoteStatus(q.status)
  const canAnswer = q.status === 'QUOTED'
  const canPay = q.status === 'QUOTED' || q.status === 'ACCEPTED'
  const short = canPay && q.quoted_amount ? Math.max(0, q.quoted_amount - (Number(balance) || 0)) : 0
  const quoteDocs = docs.filter((d) => d.freight_quote_id === q.id)

  const act = async (fn: () => Promise<unknown>, message: string) => {
    setError('')
    setDone('')
    try {
      await fn()
      setDone(message)
    } catch (err) {
      setError(apiErrorMessage(err))
    }
  }

  const details: [string, string][] = [
    ['Mode', q.mode === 'AIR' ? 'Air freight' : `Sea freight · ${q.load_type}`],
    ['From', q.origin_address],
    ['To', q.destination_address],
    q.containers ? ['Containers', String(q.containers)] : ['Pieces', String(q.pieces)],
    ...(q.piece_length_cm ? [['Size per piece', `${q.piece_length_cm} × ${q.piece_width_cm} × ${q.piece_height_cm} cm`] as [string, string]] : []),
    ['Gross weight', `${q.gross_weight_kg} kg`],
    ...(q.volume_cbm ? [['Volume', `${q.volume_cbm} CBM`] as [string, string]] : []),
    ...(q.chargeable_weight_kg ? [['Chargeable weight', `${q.chargeable_weight_kg} kg`] as [string, string]] : []),
    ['Cargo type', CARGO[q.cargo_type] ?? q.cargo_type],
    ['Customs clearing and delivery', q.include_customs ? 'Included' : 'Not included'],
    ...(q.description ? [['Description', q.description] as [string, string]] : []),
    ['Requested', longDate(q.created_at)],
  ]

  return (
    <div className="mx-auto w-full max-w-[1100px] space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <Link href="/freight-quotes" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5B6675] hover:text-[#3D47F2]"><ArrowLeft size={16} /> Freight quotes</Link>
      {params.get('created') === '1' && q.status === 'REQUESTED' && (
        <div className="flex items-start gap-3 rounded-2xl bg-[#E6F4EC] p-4 text-[#1E6B3C]">
          <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
          <p className="text-sm">Request sent. Our freight team will price it and email you when your quote is ready, usually the same working day.</p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold text-[#14202E] sm:text-3xl">{q.reference}</h1>
        <StatusPill tone={s.tone}>{s.label}</StatusPill>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section className={`${CARD} p-6`}>
          <h2 className="text-lg font-bold text-[#14202E]">Shipment details</h2>
          <dl className="mt-3 divide-y divide-[#EEF0F5]">
            {details.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[150px_1fr] gap-3 py-2.5 text-sm">
                <dt className="text-[#5B6675]">{k}</dt>
                <dd className="font-semibold text-[#14202E]">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="space-y-6">
          <section className={`${CARD} p-6`}>
            <h2 className="text-lg font-bold text-[#14202E]">Your quote</h2>
            {q.quoted_amount ? (
              <>
                <p className="mt-2 text-3xl font-extrabold text-[#3D47F2]">{naira(q.quoted_amount)}</p>
                <p className="mt-1 text-sm text-[#5B6675]">
                  {q.status === 'PAID' ? `Paid ${longDate(q.paid_at)}` : q.valid_until ? `Valid until ${longDate(q.valid_until)}` : ''}
                  {q.transit_time ? ` · Transit ${q.transit_time}` : ''}
                </p>
                {q.quote_notes && <p className="mt-4 whitespace-pre-line rounded-xl bg-[#F8F9FC] p-4 text-sm leading-relaxed text-[#3A4654]">{q.quote_notes}</p>}
              </>
            ) : (
              <p className="mt-2 text-[15px] text-[#5B6675]">
                {q.status === 'REQUESTED' ? 'Our freight team is pricing this request. We will email you when it is ready.' : 'No price on this request.'}
              </p>
            )}

            {error && <p role="alert" className="mt-4 text-sm text-[#E5332A]">{error}</p>}
            {done && <p role="status" className="mt-4 text-sm text-[#1E7A43]">{done}</p>}

            <div className="mt-5 grid gap-2.5">
              {canPay && q.quoted_amount && (
                short > 0 ? (
                  <>
                    <p className="text-sm text-[#3A4654]">Your wallet is {naira(short)} short. Top up, then pay here.</p>
                    <Link href="/topup" className="flex h-12 items-center justify-center rounded-full bg-[#3D47F2] font-bold text-white hover:bg-[#2A33D6]">Top up wallet</Link>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={pay.isPending}
                    onClick={() => { if (window.confirm(`Pay ${naira(q.quoted_amount)} from your wallet for ${q.reference}?`)) act(() => pay.mutateAsync(q.id), 'Paid. Our freight team will be in touch to arrange pick-up.') }}
                    className="h-12 rounded-full bg-[#3D47F2] font-bold text-white hover:bg-[#2A33D6] disabled:opacity-60"
                  >
                    {pay.isPending ? 'Paying…' : `Accept and pay ${naira(q.quoted_amount)}`}
                  </button>
                )
              )}
              {canAnswer && (
                <div className="grid grid-cols-2 gap-2.5">
                  <button type="button" disabled={respond.isPending} onClick={() => act(() => respond.mutateAsync({ id: q.id, action: 'accept' }), 'Accepted. Pay from your wallet when you are ready, or our team will send payment details.')} className="h-11 rounded-full border border-[#3D47F2] text-sm font-bold text-[#3D47F2] hover:bg-[#F3F5FF]">Accept, pay later</button>
                  <button type="button" disabled={respond.isPending} onClick={() => { if (window.confirm('Decline this quote?')) act(() => respond.mutateAsync({ id: q.id, action: 'decline' }), 'Quote declined.') }} className="h-11 rounded-full border border-[#CBD0DB] text-sm font-bold text-[#5B6675] hover:bg-[#F8F9FC]">Decline</button>
                </div>
              )}
              {q.status === 'REQUESTED' && (
                <button type="button" disabled={respond.isPending} onClick={() => { if (window.confirm('Cancel this request?')) act(() => respond.mutateAsync({ id: q.id, action: 'cancel' }), 'Request cancelled.') }} className="h-11 rounded-full border border-[#CBD0DB] text-sm font-bold text-[#5B6675] hover:bg-[#F8F9FC]">Cancel request</button>
              )}
              {q.status === 'EXPIRED' && (
                <Link href="/inbox" className="flex h-11 items-center justify-center rounded-full border border-[#3D47F2] text-sm font-bold text-[#3D47F2] hover:bg-[#F3F5FF]">Ask us to re-quote</Link>
              )}
            </div>
          </section>

          <section className={`${CARD} p-6`}>
            <h2 className="text-lg font-bold text-[#14202E]">Documents</h2>
            {quoteDocs.length === 0 ? (
              <p className="mt-2 text-sm text-[#5B6675]">Invoices, waybills and customs papers for this shipment will appear here.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#EEF0F5]">
                {quoteDocs.map((d) => (
                  <li key={`${d.kind}-${d.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span><b className="text-[#14202E]">{d.title}</b><span className="block text-xs text-[#5B6675]">{d.kind === 'RECEIPT' ? 'Receipt' : DOCUMENT_TYPE_LABELS[d.type]}</span></span>
                    {d.kind === 'RECEIPT' ? (
                      <Link href={`/receipts/${d.id}`} className="font-bold text-[#3D47F2]">Open</Link>
                    ) : (
                      <a href={d.file_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-[#3D47F2]"><Download size={15} /> Download</a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

export default function FreightQuoteDetailPage() {
  return (
    <UserAppLayout activeNav="freight" contentBgClass="bg-[#F6F7FB]">
      <Suspense fallback={null}>
        <QuoteDetail />
      </Suspense>
    </UserAppLayout>
  )
}
