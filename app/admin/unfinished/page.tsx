'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Loader2, Mail, MessageCircle, Phone, Search, X } from 'lucide-react'
import { ACARD, AINPUT, AdminTitle, Chip, Segmented, Stat, personName } from '@/components/admin/ui'
import {
  adminGetShipmentDraft,
  adminListShipmentDrafts,
  type AdminDraftRow,
  type AdminDraftStatus,
} from '@/lib/api/shipment-drafts-api'

const STEP_LABEL: Record<string, string> = {
  sender: 'Sender',
  receiver: 'Receiver',
  package: 'Package',
  payment: 'Payment',
  finish: 'Review',
}

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

const route = (r: AdminDraftRow) => `${r.sender_city || '—'} → ${r.receiver_city || '—'}`

// WhatsApp needs the number in international form without "+" or spaces.
const waLink = (phone?: string | null) => {
  if (!phone) return null
  let digits = phone.replace(/[^0-9]/g, '')
  if (digits.startsWith('0')) digits = `234${digits.slice(1)}`
  return digits.length >= 10 ? `https://wa.me/${digits}` : null
}

function customerPhone(r: AdminDraftRow) {
  return r.user?.phone_number || r.sender_phone
}

export default function UnfinishedBookingsPage() {
  const [status, setStatus] = useState<AdminDraftStatus>('open')
  const [days, setDays] = useState(30)
  const [q, setQ] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState<string | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'shipment-drafts', status, days, search, page],
    queryFn: () => adminListShipmentDrafts({ status, days, q: search || undefined, page }),
  })
  const rows = data?.data ?? []
  const s = data?.summary

  return (
    <div className="p-4 lg:p-6">
      <AdminTitle
        title="Unfinished bookings"
        badge="NEW"
        subtitle="Parcels customers started on Send a parcel but did not book. Follow up while they still need to ship."
        actions={
          <select value={days} onChange={(e) => { setDays(Number(e.target.value)); setPage(1) }} className={`${AINPUT} w-auto`} aria-label="Period">
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Stat label="Started" value={s?.started ?? '—'} note={`last ${days} days`} />
        <Stat label="Not booked" value={s?.open ?? '—'} tone="orange" note="to follow up" />
        <Stat label="Booked" value={s?.booked ?? '—'} tone="green" note="finished from a saved form" />
        <Stat label="Booked rate" value={s?.booked_pct != null ? `${s.booked_pct}%` : '—'} note="started that became bookings" />
      </div>

      <section className={`${ACARD} mt-5 overflow-hidden`}>
        <div className="flex flex-col gap-3 border-b border-[#E6E8EE] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <Segmented
            value={status}
            onChange={(v) => { setStatus(v); setPage(1) }}
            options={[['open', 'Not booked'], ['booked', 'Booked'], ['all', 'All']]}
          />
          <form
            className="relative w-full sm:w-72"
            onSubmit={(e) => { e.preventDefault(); setSearch(q.trim()); setPage(1) }}
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6675]" aria-hidden="true" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Customer, receiver or city" className={`${AINPUT} pl-9`} aria-label="Search unfinished bookings" />
          </form>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-[#E6E8EE] text-left">
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Route</th>
                <th className="px-4 py-3">Receiver</th>
                <th className="px-4 py-3">Stopped at</th>
                <th className="px-4 py-3">Last saved</th>
                <th className="px-4 py-3"><span className="sr-only">Contact</span></th>
              </tr>
            </thead>
            <tbody>
              {isLoading && <tr><td colSpan={6} className="px-4 py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-[#5B6675]" /></td></tr>}
              {!isLoading && !rows.length && (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-[#5B6675]">
                  {status === 'open' ? 'No unfinished bookings in this period.' : 'Nothing here yet.'} Customers&apos; Send a parcel forms show here as soon as they start typing.
                </td></tr>
              )}
              {rows.map((r) => {
                const phone = customerPhone(r)
                const wa = waLink(phone)
                return (
                  <tr key={r.id} className="cursor-pointer border-b border-[#EEF0F5] last:border-0 hover:bg-[#F8F9FC]" onClick={() => setOpenId(r.id)}>
                    <td className="px-4 py-3.5">
                      <b className="block text-[#14202E]">{personName(r.user)}</b>
                      <span className="text-xs text-[#5B6675]">{r.user?.email}</span>
                    </td>
                    <td className="px-4 py-3.5 text-[#475467]">{route(r)}{r.package_weight_kg ? <span className="block text-xs text-[#5B6675]">{r.package_weight_kg} kg</span> : null}</td>
                    <td className="px-4 py-3.5 text-[#475467]">{r.receiver_name || '—'}</td>
                    <td className="px-4 py-3.5">
                      {r.completed_at
                        ? <Chip tone="g">Booked</Chip>
                        : <Chip tone={r.step === 'payment' || r.step === 'finish' ? 'r' : 'o'}>{STEP_LABEL[r.step] || r.step}</Chip>}
                    </td>
                    <td className="px-4 py-3.5 text-[#475467]">{when(r.updated_at)}</td>
                    <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1.5">
                        {r.completed_shipment_id && (
                          <Link href={`/admin/orders/${r.completed_shipment_id}`} className="h-9 rounded-[10px] border border-[#D5D9E2] bg-white px-3 text-sm font-semibold leading-9 hover:bg-[#F7F8FB]">Order</Link>
                        )}
                        {wa && <a href={wa} target="_blank" rel="noreferrer" aria-label="WhatsApp customer" className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#D5D9E2] hover:bg-[#F7F8FB]"><MessageCircle className="h-4 w-4" /></a>}
                        {phone && <a href={`tel:${phone}`} aria-label="Call customer" className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#D5D9E2] hover:bg-[#F7F8FB]"><Phone className="h-4 w-4" /></a>}
                        {r.user?.email && <a href={`mailto:${r.user.email}`} aria-label="Email customer" className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#D5D9E2] hover:bg-[#F7F8FB]"><Mail className="h-4 w-4" /></a>}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#E6E8EE] px-5 py-3 text-sm">
            <span className="text-[#5B6675]">Page {data.currentPage} of {data.totalPages} · {data.totalItems} forms</span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="h-9 rounded-[10px] border border-[#D5D9E2] px-3 font-semibold disabled:opacity-50">Previous</button>
              <button type="button" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)} className="h-9 rounded-[10px] border border-[#D5D9E2] px-3 font-semibold disabled:opacity-50">Next</button>
            </div>
          </div>
        )}
      </section>

      {openId && <DraftDrawer id={openId} onClose={() => setOpenId(null)} />}
    </div>
  )
}

function DraftDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const { data: d, isLoading } = useQuery({ queryKey: ['admin', 'shipment-draft', id], queryFn: () => adminGetShipmentDraft(id) })
  const f = d?.data
  const section = (title: string, rows: [string, string | undefined | null][]) => (
    <div className="mt-5">
      <h3 className="text-xs font-bold uppercase tracking-wider text-[#5B6675]">{title}</h3>
      <dl className="mt-2 divide-y divide-[#EEF0F5] rounded-xl border border-[#E6E8EE]">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[120px_1fr] gap-3 px-3 py-2 text-sm">
            <dt className="text-[#5B6675]">{k}</dt>
            <dd className="font-medium text-[#14202E]">{v || '—'}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
  const pkg = f?.package
  const dims = pkg && (pkg.length || pkg.width || pkg.height) ? `${pkg.length || '—'} × ${pkg.width || '—'} × ${pkg.height || '—'} ${pkg.dimensionUnit || 'cm'}` : null

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose}>
      <aside className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()} aria-label="Unfinished booking">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-[#5B6675]">Unfinished booking</p>
            <h2 className="text-lg font-bold text-[#14202E]">{d ? personName(d.user) : '…'}</h2>
            {d && <p className="text-sm text-[#5B6675]">Started {when(d.created_at)} · last saved {when(d.updated_at)}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 hover:bg-[#F7F8FB]"><X className="h-5 w-5" /></button>
        </div>
        {isLoading && <Loader2 className="mx-auto mt-10 h-5 w-5 animate-spin text-[#5B6675]" />}
        {f && (
          <>
            {section('Sender', [['Name', f.sender.name], ['Phone', f.sender.phone], ['Email', f.sender.email], ['Address', f.sender.address], ['Details', f.sender.addressDetails]])}
            {section('Receiver', [['Name', f.receiver.name], ['Phone', f.receiver.phone], ['Email', f.receiver.email], ['Address', f.receiver.address], ['Details', f.receiver.addressDetails]])}
            {section('Package', [
              ['Category', pkg?.category ? pkg.category.replace(/_/g, ' ').toLowerCase() : null],
              ['Description', pkg?.description],
              ['Weight', pkg?.weight ? `${pkg.weight} ${pkg.weightUnit || 'kg'}` : null],
              ['Size', dims],
              ['Value', pkg?.declaredValue ? `${pkg.declaredValueCurrency || 'NGN'} ${pkg.declaredValue}` : null],
            ])}
            {section('Extras', [
              ['Pick-up', f.extras?.pickupDate ? `${f.extras.pickupDate} ${f.extras.pickupWindow || ''}` : null],
              ['Insurance', f.extras?.insured ? 'Wanted' : 'No'],
              ['Pays by', f.payment_method === 'card' ? 'Card' : 'Wallet'],
            ])}
            <div className="sticky bottom-0 -mx-6 mt-6 border-t border-[#EEF0F5] bg-white px-6 py-4">
              {d?.completed_shipment_id ? (
                <Link href={`/admin/orders/${d.completed_shipment_id}`} className="flex h-11 w-full items-center justify-center rounded-full border border-[#D6D9E4] text-sm font-bold text-[#14202E] hover:border-[#4043FF]">Booked: open the order</Link>
              ) : (
                <>
                  <Link href={`/admin/orders/new?draft=${id}`} className="flex h-11 w-full items-center justify-center rounded-full bg-[#4043FF] text-sm font-bold text-white hover:bg-[#3134E0]">Finish this booking for the customer</Link>
                  <p className="mt-2 text-center text-xs text-[#5B6675]">Opens the order form filled in. Add what&apos;s missing, then charge their wallet or let them pay in the app.</p>
                </>
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
