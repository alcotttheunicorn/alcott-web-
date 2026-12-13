'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { CustomerDocumentsPanel } from '@/components/admin/CustomerDocumentsPanel'
import { adminGetFreightQuote, adminPriceFreightQuote, adminUpdateFreightQuote, apiErrorMessage } from '@/lib/api/dashboard-api'
import { StatusPill, longDate, naira, quoteStatus } from '@/components/dashboard/ui'

const inDays = (days: number) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

export default function AdminFreightQuoteDetailPage() {
  const { id } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const { data: q, isLoading } = useQuery({ queryKey: ['admin', 'freight-quote', id], queryFn: () => adminGetFreightQuote(id), enabled: !!id })
  const [amount, setAmount] = useState('')
  const [validUntil, setValidUntil] = useState(inDays(7))
  const [transit, setTransit] = useState('')
  const [notes, setNotes] = useState('')
  const [notify, setNotify] = useState(true)
  const [adminNotes, setAdminNotes] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!q) return
    if (q.quoted_amount) setAmount(String(q.quoted_amount))
    if (q.valid_until) setValidUntil(q.valid_until.slice(0, 10))
    setTransit(q.transit_time ?? '')
    setNotes(q.quote_notes ?? '')
    setAdminNotes(q.admin_notes ?? '')
  }, [q])

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin', 'freight-quote', id] })
    qc.invalidateQueries({ queryKey: ['admin', 'freight-quotes'] })
  }
  const done = (text: string) => { setError(''); setMessage(text); refresh() }
  const fail = (err: unknown) => { setMessage(''); setError(apiErrorMessage(err)) }

  const price = useMutation({
    mutationFn: () =>
      adminPriceFreightQuote(id, {
        quoted_amount: Number(amount),
        valid_until: new Date(`${validUntil}T23:59:00`).toISOString(),
        quote_notes: notes.trim() || undefined,
        transit_time: transit.trim() || undefined,
        notify,
      }),
    onSuccess: () => done(notify ? 'Quote sent. The customer has been emailed.' : 'Quote saved.'),
    onError: fail,
  })
  const update = useMutation({
    mutationFn: (payload: Parameters<typeof adminUpdateFreightQuote>[1]) => adminUpdateFreightQuote(id, payload),
    onSuccess: () => done('Saved.'),
    onError: fail,
  })

  if (isLoading || !q) return <div className="p-6 text-sm text-gray-500">Loading…</div>

  const s = quoteStatus(q.status)
  const canPrice = ['REQUESTED', 'QUOTED', 'EXPIRED'].includes(q.status)
  const customer = [q.user?.first_name, q.user?.last_name].filter(Boolean).join(' ') || q.user?.email
  const rows: [string, string][] = [
    ['Customer', `${customer} · ${q.user?.email ?? ''}`],
    ['Phone', q.contact_phone || q.user?.phone_number || '—'],
    ['Mode', q.mode === 'AIR' ? 'Air freight' : `Sea freight · ${q.load_type}`],
    ['From', q.origin_address],
    ['To', q.destination_address],
    q.containers ? ['Containers', String(q.containers)] : ['Pieces', String(q.pieces)],
    ['Size per piece', q.piece_length_cm ? `${q.piece_length_cm} × ${q.piece_width_cm} × ${q.piece_height_cm} cm` : '—'],
    ['Gross weight', `${q.gross_weight_kg} kg`],
    ['Volume', q.volume_cbm ? `${q.volume_cbm} CBM` : '—'],
    ['Chargeable weight', q.chargeable_weight_kg ? `${q.chargeable_weight_kg} kg` : '—'],
    ['Cargo type', q.cargo_type],
    ['Customs and delivery', q.include_customs ? 'Yes' : 'No'],
    ['Description', q.description || '—'],
    ['Requested', longDate(q.created_at)],
  ]

  return (
    <div className="p-4 lg:p-6">
      <AdminPageHeader title={`FREIGHT QUOTE ${q.reference}`} backHref="/admin/freight-quotes">
        <StatusPill tone={s.tone}>{s.label}</StatusPill>
      </AdminPageHeader>
      {message && <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="grid items-start gap-6 xl:grid-cols-[1.2fr_1fr]">
        <div className="space-y-6">
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="text-sm font-bold text-gray-900">Request</h2>
            <dl className="mt-3 divide-y divide-gray-100 text-sm">
              {rows.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[160px_1fr] gap-3 py-2"><dt className="text-gray-500">{k}</dt><dd className="font-medium text-gray-900">{v}</dd></div>
              ))}
            </dl>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="text-sm font-bold text-gray-900">Internal notes</h2>
            <p className="text-xs text-gray-500">Agent rates, carrier, anything the team should know. Never shown to the customer.</p>
            <textarea rows={4} value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)} className="mt-2 w-full rounded-lg border border-gray-200 p-3 text-sm" />
            <button type="button" onClick={() => update.mutate({ admin_notes: adminNotes })} className="mt-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white">Save notes</button>
          </div>
        </div>
        <div className="space-y-6">
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="text-sm font-bold text-gray-900">{q.quoted_amount ? 'Quote' : 'Price this request'}</h2>
            {q.quoted_amount && (
              <p className="mt-2 text-sm text-gray-600">
                Current: <b className="text-gray-900">{naira(q.quoted_amount)}</b>, valid until {longDate(q.valid_until)}
                {q.paid_at ? ` · paid ${longDate(q.paid_at)}` : q.accepted_at ? ` · accepted ${longDate(q.accepted_at)}` : ''}
              </p>
            )}
            {canPrice ? (
              <form className="mt-3 grid gap-3" onSubmit={(e) => { e.preventDefault(); if (!(Number(amount) > 0)) { setError('Enter the total price in naira'); return } price.mutate() }}>
                <label className="grid gap-1 text-sm font-semibold text-gray-700">Total price (₦), all in<input type="number" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-10 rounded-lg border border-gray-200 px-3 text-sm font-normal" /></label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="grid gap-1 text-sm font-semibold text-gray-700">Valid until<input type="date" value={validUntil} min={inDays(0)} onChange={(e) => setValidUntil(e.target.value)} className="h-10 rounded-lg border border-gray-200 px-3 text-sm font-normal" /></label>
                  <label className="grid gap-1 text-sm font-semibold text-gray-700">Transit time<input value={transit} onChange={(e) => setTransit(e.target.value)} placeholder="e.g. 7–10 days" className="h-10 rounded-lg border border-gray-200 px-3 text-sm font-normal" /></label>
                </div>
                <label className="grid gap-1 text-sm font-semibold text-gray-700">Notes for the customer<textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What is included: freight, origin charges, clearing, delivery. Exclusions: duty, storage." className="rounded-lg border border-gray-200 p-3 text-sm font-normal" /></label>
                <label className="flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Email the customer</label>
                <button type="submit" disabled={price.isPending} className="h-11 rounded-lg bg-[#4043FF] text-sm font-semibold text-white hover:bg-[#3333CC] disabled:opacity-60">{price.isPending ? 'Saving…' : q.quoted_amount ? 'Update and send quote' : 'Send quote'}</button>
              </form>
            ) : (
              <p className="mt-2 text-sm text-gray-500">This quote is {s.label.toLowerCase()} and can&apos;t be re-priced.</p>
            )}
            <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
              {['QUOTED', 'ACCEPTED'].includes(q.status) && (
                <button type="button" onClick={() => { if (window.confirm('Mark as paid outside the wallet (e.g. bank transfer)? Check the money has arrived first.')) update.mutate({ status: 'PAID' }) }} className="rounded-lg border border-green-600 px-3 py-2 text-sm font-semibold text-green-700">Mark paid (bank transfer)</button>
              )}
              {['REQUESTED', 'QUOTED', 'ACCEPTED', 'EXPIRED'].includes(q.status) && (
                <button type="button" onClick={() => { if (window.confirm('Cancel this quote?')) update.mutate({ status: 'CANCELLED' }) }} className="rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-600">Cancel quote</button>
              )}
            </div>
          </div>
          <CustomerDocumentsPanel freightQuoteId={q.id} />
        </div>
      </div>
    </div>
  )
}
