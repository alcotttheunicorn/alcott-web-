'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ExternalLink } from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { RecordMailPanel } from '@/components/admin/mail/MailParts'
import { StatusPill, longDate, naira } from '@/components/dashboard/ui'
import { useProfile } from '@/hooks/use-profile'
import { ORDER_STEPS, adminShopApi, errorText, money, orderStatus, type ShopItemStatus, type ShopOrder, type ShopOrderItem } from '@/lib/api/shop-api'

const ITEM_STATUS: [ShopItemStatus, string][] = [['PENDING', 'Not bought yet'], ['PURCHASED', 'Bought'], ['RECEIVED', 'At hub'], ['UNAVAILABLE', 'Not available']]
const BTN = 'h-9 rounded-lg px-3 text-sm font-semibold disabled:opacity-50'

function ItemRow({ order, item, canEdit, canRefund, onSaved }: { order: ShopOrder; item: ShopOrderItem; canEdit: boolean; canRefund: boolean; onSaved: (o: ShopOrder) => void }) {
  const [ref, setRef] = useState(item.store_order_ref ?? '')
  const [cost, setCost] = useState(item.actual_cost ?? '')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const locked = item.status === 'REFUNDED' || order.status === 'CANCELLED'
  const save = async (p: { status?: ShopItemStatus; store_order_ref?: string; actual_cost?: string }) => {
    setBusy(true)
    setErr('')
    try { onSaved(await adminShopApi.updateItem(order.id, item.id, p)) } catch (e) { setErr(errorText(e)) } finally { setBusy(false) }
  }
  const refund = async () => {
    const reason = window.prompt('Why is this item being refunded? The customer sees this.', 'The store could not supply this item')
    if (!reason) return
    setBusy(true)
    setErr('')
    try { onSaved(await adminShopApi.refundItem(order.id, item.id, reason)) } catch (e) { setErr(errorText(e)) } finally { setBusy(false) }
  }
  return (
    <li className="space-y-2 px-5 py-4">
      <div className="flex gap-3">
        <div className="flex h-16 w-16 flex-none items-center justify-center rounded-lg border border-[#E6E8EE] bg-[#F7F8FB] p-1">
          {item.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.image} alt="" className="h-full w-full object-contain" />
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase text-[#5B6675]">{item.store} · {item.region}</p>
          <p className="text-sm font-semibold">{item.title}</p>
          <p className="text-sm text-[#3A4654]">
            {item.quantity} × {money(item.unit_price, item.currency)} = <b>{money(item.unit_price * item.quantity, item.currency)}</b> · {naira(item.price_ngn)}{item.tax_ngn ? ` + tax ${naira(item.tax_ngn)}` : ''} · ~{item.weight_kg} kg each
          </p>
          {item.note ? <p className="mt-1 rounded bg-[#FFF8E1] px-2 py-1 text-sm"><b>Customer wants:</b> {item.note}</p> : null}
          {item.source === 'APP' ? <p className="mt-1 rounded bg-[#FDECEA] px-2 py-1 text-sm text-[#B42318]"><b>Check the price:</b> added in the Alcott app, so the price came from the store page on the customer&apos;s phone.</p> : null}
          {item.source === 'LINK' ? <p className="mt-1 rounded bg-[#FDECEA] px-2 py-1 text-sm text-[#B42318]"><b>Check the price:</b> added from a link the customer pasted. We read the price from the store page; confirm it before buying.</p> : null}
          {item.source === 'LINK_TYPED' ? <p className="mt-1 rounded bg-[#FDECEA] px-2 py-1 text-sm text-[#B42318]"><b>Check the price:</b> the customer typed this price from a pasted link. Confirm it on the store&apos;s website and contact the customer if it is different.</p> : null}
          {item.url ? <a href={item.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-[#4043FF] hover:underline">Open in store <ExternalLink size={14} /></a> : null}
        </div>
        <div className="text-right">
          {item.status === 'REFUNDED' ? <StatusPill tone="grey">Refunded {item.refund_ngn ? naira(item.refund_ngn) : ''}</StatusPill> : null}
        </div>
      </div>
      {!locked ? (
        <div className="flex flex-wrap items-end gap-2 pl-[76px]">
          <label className="text-xs text-[#5B6675]">Status
            <select value={item.status} disabled={!canEdit || busy} onChange={(e) => save({ status: e.target.value as ShopItemStatus })} className="mt-0.5 block h-9 rounded-lg border border-[#E6E8EE] bg-white px-2 text-sm">
              {ITEM_STATUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label className="text-xs text-[#5B6675]">Store order no.
            <input value={ref} disabled={!canEdit} onChange={(e) => setRef(e.target.value)} className="mt-0.5 block h-9 w-40 rounded-lg border border-[#E6E8EE] px-2 text-sm" />
          </label>
          <label className="text-xs text-[#5B6675]">Actual cost
            <input value={cost} disabled={!canEdit} onChange={(e) => setCost(e.target.value)} placeholder="$0.00" className="mt-0.5 block h-9 w-28 rounded-lg border border-[#E6E8EE] px-2 text-sm" />
          </label>
          {canEdit && (ref !== (item.store_order_ref ?? '') || cost !== (item.actual_cost ?? '')) ? (
            <button type="button" disabled={busy} onClick={() => save({ store_order_ref: ref, actual_cost: cost })} className={`${BTN} bg-[#3D47F2] text-white`}>Save</button>
          ) : null}
          {canRefund && ['PAID', 'PURCHASING', 'AT_HUB'].includes(order.status) ? (
            <button type="button" disabled={busy} onClick={refund} className={`${BTN} ml-auto border border-red-200 text-red-700 hover:bg-red-50`}>Refund item</button>
          ) : null}
        </div>
      ) : null}
      {err ? <p className="pl-[76px] text-sm text-red-600" role="alert">{err}</p> : null}
    </li>
  )
}

export default function AdminShopOrderPage() {
  const { id } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const { profile } = useProfile()
  const perms = profile?.admin_permissions
  const canEdit = !perms || perms.areas.orders === 'EDIT'
  const canRefund = !perms || perms.areas.finance === 'EDIT'
  const { data: o, isLoading, error } = useQuery({ queryKey: ['admin', 'shop', 'order', id], queryFn: () => adminShopApi.order(id) })
  const [note, setNote] = useState<string | null>(null)
  const [statusNote, setStatusNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const put = (order: ShopOrder) => {
    qc.setQueryData(['admin', 'shop', 'order', id], order)
    qc.invalidateQueries({ queryKey: ['admin', 'shop', 'orders'] })
  }

  if (isLoading) return <p className="p-6 text-sm text-[#5B6675]">Loading…</p>
  if (error || !o) return <p className="p-6 text-sm text-red-600">Could not load this order.</p>

  const s = orderStatus(o.status)
  const at = ORDER_STEPS.findIndex(([k]) => k === o.status)
  const nextStep = at >= 0 && at < ORDER_STEPS.length - 1 ? ORDER_STEPS[at + 1] : null

  const move = async (to: (typeof ORDER_STEPS)[number][0]) => {
    setBusy(true)
    setErr('')
    try {
      put(await adminShopApi.setStatus(o.id, to, statusNote.trim() || undefined))
      setStatusNote('')
    } catch (e) { setErr(errorText(e)) } finally { setBusy(false) }
  }
  const cancel = async () => {
    const reason = window.prompt(`Cancel ${o.reference} and refund ${naira(o.total_ngn - o.refunded_ngn)} to the customer's wallet? Give the reason the customer will see.`)
    if (!reason) return
    setBusy(true)
    setErr('')
    try { put(await adminShopApi.cancel(o.id, reason)) } catch (e) { setErr(errorText(e)) } finally { setBusy(false) }
  }
  const saveNote = async () => {
    setBusy(true)
    try { put(await adminShopApi.saveNote(o.id, note ?? '')); setNote(null) } catch (e) { setErr(errorText(e)) } finally { setBusy(false) }
  }

  return (
    <div className="space-y-4 p-4 lg:p-6">
      <AdminPageHeader title={`SHOP & SHIP · ${o.reference}`} backHref="/admin/shop" />
      <div className="flex flex-wrap items-center gap-3">
        <StatusPill tone={s.tone}>{s.label}</StatusPill>
        <span className="text-sm text-[#5B6675]">Paid {longDate(o.created_at)}</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="overflow-hidden rounded-2xl border border-[#E6E8EE] bg-white">
          <h2 className="border-b border-[#EEF0F4] px-5 py-3 font-bold">Items to buy</h2>
          <ul className="divide-y divide-[#EEF0F4]">
            {o.items.map((i) => <ItemRow key={i.id} order={o} item={i} canEdit={canEdit} canRefund={canRefund} onSaved={put} />)}
          </ul>
        </section>

        <aside className="space-y-4">
          {o.status !== 'CANCELLED' && canEdit ? (
            <section className="space-y-2 rounded-2xl border border-[#E6E8EE] bg-white p-4">
              <h2 className="font-bold">Move order</h2>
              <input value={statusNote} onChange={(e) => setStatusNote(e.target.value)} maxLength={300} placeholder="Note for the customer (optional), e.g. flight or AWB" className="h-10 w-full rounded-lg border border-[#E6E8EE] px-3 text-sm" />
              {nextStep ? (
                <button type="button" disabled={busy} onClick={() => move(nextStep[0])} className={`${BTN} w-full bg-[#4043FF] text-white`}>Mark as: {nextStep[1]}</button>
              ) : null}
              {at > 0 ? (
                <button type="button" disabled={busy} onClick={() => move(ORDER_STEPS[at - 1][0])} className={`${BTN} w-full border border-[#E6E8EE] text-[#3A4654]`}>Undo: back to {ORDER_STEPS[at - 1][1]}</button>
              ) : null}
              {canRefund && ['PAID', 'PURCHASING', 'AT_HUB'].includes(o.status) ? (
                <button type="button" disabled={busy} onClick={cancel} className={`${BTN} w-full border border-red-200 text-red-700 hover:bg-red-50`}>Cancel and refund</button>
              ) : null}
              {err ? <p className="text-sm text-red-600" role="alert">{err}</p> : null}
            </section>
          ) : null}

          <section className="rounded-2xl border border-[#E6E8EE] bg-white p-4 text-sm">
            <h2 className="mb-2 font-bold">Customer and delivery</h2>
            <p>{[o.user?.first_name, o.user?.last_name].filter(Boolean).join(' ')} · {o.user?.email}</p>
            <p className="mt-2 font-semibold">{o.delivery_name} · {o.delivery_phone}</p>
            <p className="text-[#5B6675]">{o.delivery_address}</p>
          </section>

          <section className="rounded-2xl border border-[#E6E8EE] bg-white p-4 text-sm">
            <h2 className="mb-2 font-bold">Payment</h2>
            <dl className="space-y-1">
              <div className="flex justify-between"><dt>Items</dt><dd>{naira(o.items_ngn)}</dd></div>
              <div className="flex justify-between"><dt>US tax</dt><dd>{naira(o.tax_ngn)}</dd></div>
              {o.shipping_lines.map((l) => <div key={l.region} className="flex justify-between"><dt>Shipping {l.region} ({l.weight_kg} kg est.)</dt><dd>{naira(l.price_ngn)}</dd></div>)}
              <div className="flex justify-between"><dt>Duty</dt><dd>{naira(o.duty_ngn)}</dd></div>
              <div className="flex justify-between"><dt>Service fee</dt><dd>{naira(o.fee_ngn)}</dd></div>
              <div className="flex justify-between border-t border-[#EEF0F4] pt-1 font-bold"><dt>Paid</dt><dd>{naira(o.total_ngn)}</dd></div>
              {o.refunded_ngn ? <div className="flex justify-between text-red-700"><dt>Refunded</dt><dd>{naira(o.refunded_ngn)}</dd></div> : null}
            </dl>
          </section>

          <section className="space-y-2 rounded-2xl border border-[#E6E8EE] bg-white p-4 text-sm">
            <h2 className="font-bold">Staff note</h2>
            <textarea value={note ?? o.staff_note ?? ''} onChange={(e) => setNote(e.target.value)} rows={3} disabled={!canEdit} className="w-full rounded-lg border border-[#E6E8EE] p-2 text-sm" placeholder="Only staff see this" />
            {note !== null && canEdit ? <button type="button" disabled={busy} onClick={saveNote} className={`${BTN} bg-[#3D47F2] text-white`}>Save note</button> : null}
          </section>

          <RecordMailPanel shopOrderId={o.id} customerEmail={o.user?.email} subject={`Your Shop & Ship order ${o.reference}`} />

          <section className="rounded-2xl border border-[#E6E8EE] bg-white p-4 text-sm">
            <h2 className="mb-2 font-bold">History</h2>
            <ol className="space-y-2">
              {(o.events ?? []).slice().reverse().map((e, n) => (
                <li key={n}>
                  <p className="font-semibold">{e.status.replace(/_/g, ' ').toLowerCase()}{e.by ? <span className="font-normal text-[#5B6675]"> · {e.by}</span> : null}</p>
                  {e.note ? <p className="text-[#5B6675]">{e.note}</p> : null}
                  <p className="text-xs text-[#8A94A6]">{longDate(e.created_at)}</p>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  )
}
