'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, Plus, Printer } from 'lucide-react'
import { ACARD, ABTN, ABTN_OUTLINE, AINPUT, AdminTitle, Chip, Notice, Segmented } from '@/components/admin/ui'
import { ShipmentLabel } from '@/components/admin/ShipmentLabel'
import { getAdminShipment } from '@/lib/api/admin-api'
import { apiError, hubApi, shortDateTime, type BookingStatus, type CarrierBooking } from '@/lib/api/hub-api'
import type { ShipmentData } from '@/lib/api/types'

type Tab = 'upcoming' | 'requested' | 'past'
const STATUS: Record<BookingStatus, [string, 'g' | 'o' | 'n' | 'r']> = {
  CONFIRMED: ['Confirmed', 'g'],
  REQUESTED: ['Requested', 'o'],
  DONE: ['Flown / sailed', 'n'],
  CANCELLED: ['Cancelled', 'r'],
}
const CARRIERS = ['Turkish Cargo', 'Ethiopian Cargo', 'Qatar Airways Cargo', 'Emirates SkyCargo', 'Air Peace Cargo', 'British Airways World Cargo', 'Delta Cargo', 'MSC', 'Maersk', 'CMA CGM', 'DHL Express (partner)', 'GIG Logistics (partner)']

export default function BookingsPage() {
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>('upcoming')
  const [selected, setSelected] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const list = useQuery({ queryKey: ['admin', 'bookings', tab], queryFn: () => hubApi.bookings(tab) })
  const rows = list.data ?? []
  const current = rows.find((b) => b.id === selected) ?? rows.find((b) => b.manifest_id) ?? rows[0]

  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: BookingStatus }) => hubApi.updateBooking(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'bookings'] }),
    onError: (e) => setNotice({ kind: 'error', text: apiError(e) }),
  })

  return (
    <div className="p-4 lg:p-6">
      <AdminTitle
        title="Carrier bookings and labels"
        badge="NEW"
        subtitle="Space booked with airlines, shipping lines and partners, and parcel labels"
        actions={<a href="#new-booking" className={ABTN}><Plus className="h-4 w-4" /> New booking</a>}
      />
      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}

      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          <section className={`${ACARD} overflow-hidden`}>
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <h2 className="text-[17px] font-semibold text-[#14202E]">Bookings</h2>
              <Segmented<Tab> value={tab} onChange={setTab} options={[['upcoming', 'Upcoming'], ['requested', 'Requested'], ['past', 'Past']]} />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-sm">
                <thead>
                  <tr className="border-y border-[#E6E8EE] text-left">
                    <th className="px-4 py-3">Booking</th>
                    <th className="px-4 py-3">Carrier and route</th>
                    <th className="px-4 py-3">Departs</th>
                    <th className="px-4 py-3 text-right">Space</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {list.isLoading && <tr><td colSpan={5} className="px-4 py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-[#5B6675]" /></td></tr>}
                  {!list.isLoading && !rows.length && <tr><td colSpan={5} className="px-4 py-10 text-center text-[#5B6675]">No bookings here.</td></tr>}
                  {rows.map((b) => (
                    <tr key={b.id} onClick={() => setSelected(b.id)} className={`cursor-pointer border-b border-[#EEF0F5] last:border-0 hover:bg-[#F7F8FB] ${current?.id === b.id ? 'bg-[#F0F1FF]' : ''}`}>
                      <td className="px-4 py-3.5 font-semibold text-[#14202E]">{b.ref}</td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#14202E]">{b.carrier}</p>
                        <p className="text-xs text-[#5B6675]">{[b.voyage, b.route].filter(Boolean).join(' · ')}{b.manifest ? ` · ${b.manifest.ref}` : ''}</p>
                      </td>
                      <td className="px-4 py-3.5 text-[#475467]">{b.departs_at ? shortDateTime(b.departs_at) : 'Daily pick-up'}</td>
                      <td className="px-4 py-3.5 text-right text-[#14202E]">{b.space}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <Chip tone={STATUS[b.status][1]}>{STATUS[b.status][0]}</Chip>
                          {b.status === 'REQUESTED' && (
                            <button type="button" onClick={(e) => { e.stopPropagation(); update.mutate({ id: b.id, status: 'CONFIRMED' }) }} className="text-xs font-semibold text-[#3D47F2]">Confirm</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <NewBooking onSaved={(b) => { setTab(b.status === 'REQUESTED' ? 'requested' : 'upcoming'); setSelected(b.id); setNotice({ kind: 'ok', text: `${b.ref} saved.` }) }} />
        </div>
        <LabelPreview booking={current} />
      </div>
    </div>
  )
}

function LabelPreview({ booking }: { booking?: CarrierBooking }) {
  const manifest = useQuery({ queryKey: ['admin', 'manifest', booking?.manifest_id], queryFn: () => hubApi.manifest(booking!.manifest_id!), enabled: !!booking?.manifest_id })
  const ids = (manifest.data?.items ?? []).map((i) => i.shipment_id).filter(Boolean) as string[]
  const first = useQuery({ queryKey: ['admin', 'label', ids[0]], queryFn: () => getAdminShipment(ids[0]).then((r) => r.data as ShipmentData), enabled: !!ids[0] })

  return (
    <aside className={`${ACARD} self-start overflow-hidden`}>
      <div className="flex items-center justify-between border-b border-[#E6E8EE] px-5 py-4">
        <h2 className="text-[17px] font-semibold text-[#14202E]">Label preview</h2>
        <span className="rounded-[10px] border border-[#D5D9E2] px-3 py-1.5 text-sm">4 × 6 inch</span>
      </div>
      <div className="p-5">
        {!booking?.manifest_id ? (
          <p className="text-sm text-[#5B6675]">Link a manifest to a booking to print the labels for everything on it.</p>
        ) : first.isLoading || manifest.isLoading ? (
          <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#5B6675]" />
        ) : first.data ? (
          <div className="flex justify-center overflow-hidden">
            <div className="origin-top scale-[0.78] [margin-bottom:-1.3in]"><ShipmentLabel shipment={first.data} /></div>
          </div>
        ) : (
          <p className="text-sm text-[#5B6675]">{manifest.data?.ref} has no Alcott shipments on it yet.</p>
        )}
        {ids.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link href={`/admin-print/labels?ids=${ids[0]}`} target="_blank" className={ABTN_OUTLINE}>Print 1</Link>
            <Link href={`/admin-print/labels?ids=${ids.join(',')}`} target="_blank" className={ABTN}><Printer className="h-4 w-4" /> Print all {ids.length}</Link>
          </div>
        )}
      </div>
    </aside>
  )
}

function NewBooking({ onSaved }: { onSaved: (b: CarrierBooking) => void }) {
  const qc = useQueryClient()
  const blank = { carrier: CARRIERS[0], voyage: '', departs_at: '', space: '', route: '', manifest_id: '', freight_quote_ref: '', status: 'REQUESTED' as BookingStatus }
  const [f, setF] = useState(blank)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))
  const manifests = useQuery({ queryKey: ['admin', 'manifests', 'all', 'open'], queryFn: () => hubApi.manifests({ status: 'open' }) })
  const save = useMutation({
    mutationFn: () => hubApi.createBooking({ ...f, departs_at: f.departs_at || null, manifest_id: f.manifest_id || null, freight_quote_ref: f.freight_quote_ref || null }),
    onSuccess: (b) => { qc.invalidateQueries({ queryKey: ['admin', 'bookings'] }); setF(blank); onSaved(b) },
  })
  const pickManifest = (id: string) => {
    const m = manifests.data?.find((x) => x.id === id)
    setF((x) => ({ ...x, manifest_id: id, route: m ? `${m.origin} → ${m.destination}` : x.route, voyage: m?.voyage || x.voyage, carrier: m?.carrier || x.carrier, space: m && !x.space ? `${m.weight_kg} kg` : x.space }))
  }

  return (
    <section id="new-booking" className={`${ACARD} scroll-mt-24 overflow-hidden`}>
      <h2 className="border-b border-[#E6E8EE] px-5 py-4 text-[17px] font-semibold text-[#14202E]">New booking</h2>
      <form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="p-5">
        {save.isError && <Notice kind="error">{apiError(save.error)}</Notice>}
        <div className="grid gap-3.5 sm:grid-cols-3">
          <label><span className="mb-1.5 block text-sm font-medium">Carrier</span>
            <input list="carriers" required value={f.carrier} onChange={set('carrier')} className={AINPUT} />
            <datalist id="carriers">{CARRIERS.map((c) => <option key={c} value={c} />)}</datalist>
          </label>
          <label><span className="mb-1.5 block text-sm font-medium">Flight or vessel</span><input value={f.voyage} onChange={set('voyage')} placeholder="ET 3731" className={AINPUT} /></label>
          <label><span className="mb-1.5 block text-sm font-medium">Date</span><input type="datetime-local" value={f.departs_at} onChange={set('departs_at')} className={AINPUT} /></label>
          <label><span className="mb-1.5 block text-sm font-medium">Route</span><input required value={f.route} onChange={set('route')} placeholder="LOS → ADD → LHR" className={AINPUT} /></label>
          <label><span className="mb-1.5 block text-sm font-medium">Space</span><input required value={f.space} onChange={set('space')} placeholder="270 kg · 1.62 cbm" className={AINPUT} /></label>
          <label><span className="mb-1.5 block text-sm font-medium">Manifest</span>
            <select value={f.manifest_id} onChange={(e) => pickManifest(e.target.value)} className={AINPUT}>
              <option value="">None yet</option>
              {(manifests.data ?? []).map((m) => <option key={m.id} value={m.id}>{m.ref} · {m.origin} → {m.destination}</option>)}
            </select>
          </label>
          <label><span className="mb-1.5 block text-sm font-medium">Linked RFQ</span><input value={f.freight_quote_ref} onChange={set('freight_quote_ref')} placeholder="FQ-0123 (optional)" className={AINPUT} /></label>
          <label><span className="mb-1.5 block text-sm font-medium">Status</span>
            <select value={f.status} onChange={set('status')} className={AINPUT}>
              <option value="REQUESTED">Requested</option>
              <option value="CONFIRMED">Confirmed</option>
            </select>
          </label>
          <div className="flex items-end">
            <button type="submit" disabled={save.isPending} className={`${ABTN} w-full`}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save booking</button>
          </div>
        </div>
      </form>
    </section>
  )
}
