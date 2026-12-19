'use client'

import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/components/providers/query-provider'
import { adminOrdersApi } from '@/lib/api/admin-orders-api'
import { apiErrorMessage } from '@/lib/api/dashboard-api'
import { useProfile } from '@/hooks/use-profile'

const naira = (n: number) => `NGN ${Math.round(n).toLocaleString()}`

/** Set a special price (discount, offer, agreed rate) on an unpaid order, or put it back to normal. */
export function SpecialPriceCard({ shipment }: { shipment: { id: string; status: string; price: number; list_price?: number | null; price_note?: string | null } }) {
  const qc = useQueryClient()
  const { profile } = useProfile()
  const perms = profile?.admin_permissions
  const canPrice = !perms || perms.areas.pricing === 'EDIT'
  const [mode, setMode] = useState<'percent' | 'amount'>('percent')
  const [value, setValue] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const special = typeof shipment.list_price === 'number'
  if (shipment.status !== 'UNPAID' && !special) return null
  const normal = special ? (shipment.list_price as number) : shipment.price
  const preview = mode === 'percent' ? (Number(value) > 0 && Number(value) < 100 ? normal * (1 - Number(value) / 100) : null) : Number(value) > 0 ? Number(value) : null

  const run = async (body: Parameters<typeof adminOrdersApi.setPrice>[1], ok: string) => {
    setBusy(true)
    setMsg(null)
    try {
      await adminOrdersApi.setPrice(shipment.id, body)
      await qc.invalidateQueries({ queryKey: queryKeys.admin.shipmentDetail(shipment.id) })
      setMsg({ ok: true, text: ok })
      setValue('')
    } catch (e) {
      setMsg({ ok: false, text: apiErrorMessage(e) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-2xl border border-[#E6E8EE] bg-white p-4 text-sm lg:p-5">
      <h3 className="mb-2 font-bold text-[#14202E]">Special price</h3>
      {special ? (
        <p className="mb-3 rounded-lg bg-[#EEF0FF] p-3 text-[#2A33D6]">
          Customer pays <b>{naira(shipment.price)}</b> instead of {naira(normal)}{shipment.price_note ? ` · "${shipment.price_note}"` : ''}.
        </p>
      ) : (
        <p className="mb-3 text-[#5B6675]">Normal price {naira(normal)}. Give this customer a discount or an agreed rate before they pay.</p>
      )}
      {shipment.status !== 'UNPAID' ? (
        <p className="text-xs text-[#5B6675]">The order is paid, so the price can't change. Refund any difference to the customer's wallet in Payments.</p>
      ) : !canPrice ? (
        <p className="text-xs text-[#5B6675]">Only staff with pricing rights can set special prices.</p>
      ) : (
        <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); run(mode === 'percent' ? { discount_percent: Number(value), note: note.trim() } : { price: Number(value), note: note.trim() }, 'Price updated. The customer has been told.') }}>
          <div className="flex gap-1 rounded-lg bg-[#F1F3F7] p-1">
            {([['percent', '% off'], ['amount', 'Set total']] as const).map(([k, l]) => (
              <button key={k} type="button" onClick={() => setMode(k)} className={`h-8 flex-1 rounded-md text-xs font-semibold ${mode === k ? 'bg-white shadow-sm' : 'text-[#5B6675]'}`}>{l}</button>
            ))}
          </div>
          <input type="number" min="0" step="any" value={value} onChange={(e) => setValue(e.target.value)} placeholder={mode === 'percent' ? 'Discount %' : 'Total the customer pays (NGN)'} aria-label={mode === 'percent' ? 'Discount percent' : 'Special price'} className="h-10 w-full rounded-md border border-gray-300 px-3" required />
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={140} placeholder='Note the customer sees, e.g. "Loyalty discount"' aria-label="Price note" className="h-10 w-full rounded-md border border-gray-300 px-3" required />
          {preview !== null && <p className="text-xs text-[#5B6675]">Customer will pay <b>{naira(preview)}</b>{preview < normal ? ` (saves ${naira(normal - preview)})` : ''}.</p>}
          <button type="submit" disabled={busy} className="h-10 w-full rounded-md bg-[#4043FF] text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : 'Set price'}</button>
          {special && <button type="button" disabled={busy} onClick={() => run({ reset: true }, 'Back to the normal price.')} className="h-9 w-full rounded-md border border-gray-300 text-sm font-semibold text-[#3A4654]">Back to normal price</button>}
          <p className="text-[11px] text-[#5B6675]">An unfinished card checkout at the old price is cancelled.</p>
        </form>
      )}
      {msg && <p role={msg.ok ? 'status' : 'alert'} className={`mt-2 text-xs ${msg.ok ? 'text-[#1E6B3C]' : 'text-[#B42318]'}`}>{msg.text}</p>}
    </div>
  )
}
