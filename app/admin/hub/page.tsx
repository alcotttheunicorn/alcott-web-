'use client'

import Link from 'next/link'
import { Suspense, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ImageIcon, Loader2, Plus, Printer, Search, X } from 'lucide-react'
import { ACARD, ABTN, ABTN_OUTLINE, AINPUT, AdminTitle, Chip, Notice, Segmented, Stat } from '@/components/admin/ui'
import { apiError, hubApi, uploadParcelPhoto, type HubParcel, type HubParcelStatus } from '@/lib/api/hub-api'

const naira = (n: number) => `₦${Math.round(n).toLocaleString('en-NG')}`

const STATUS: Record<HubParcelStatus, [string, 'b' | 'g' | 'o' | 'r' | 'n']> = {
  RECEIVED: ['Received', 'b'],
  WAITING_COMBINE: ['Waiting to combine', 'b'],
  READY_REPACK: ['Ready to repack', 'g'],
  REPACKED: ['Repacked', 'g'],
  HELD: ['Held', 'r'],
  BOOKED: ['Booked on flight', 'g'],
  AWAITING_TRUCK: ['Awaiting interstate truck', 'n'],
  RELEASED: ['Released', 'n'],
}

type View = 'all' | 'combine' | 'repack' | 'fees' | 'held'

function storageText(p: HubParcel) {
  if (p.status === 'BOOKED' || p.status === 'AWAITING_TRUCK') return '—'
  if (p.storage_due > 0) return <span className="font-semibold text-[#B4470C]">{naira(p.storage_due)} due</span>
  if (p.free_days_left === 0) return 'Fee from tomorrow'
  return `${p.free_days_left} day${p.free_days_left === 1 ? '' : 's'} free`
}

export default function HubWarehousePage() {
  return (
    <Suspense fallback={null}>
      <HubWarehouse />
    </Suspense>
  )
}

function HubWarehouse() {
  const qc = useQueryClient()
  const params = useSearchParams()
  const [view, setView] = useState<View>('all')
  const [q, setQ] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [receiving, setReceiving] = useState(params.get('receive') === '1')
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  useEffect(() => {
    const t = window.setTimeout(() => setSearch(q.trim()), 300)
    return () => window.clearTimeout(t)
  }, [q])

  const summary = useQuery({ queryKey: ['admin', 'hub', 'summary'], queryFn: hubApi.summary })
  const parcels = useQuery({ queryKey: ['admin', 'hub', 'parcels', view, search], queryFn: () => hubApi.parcels({ view: view === 'all' ? undefined : view, q: search || undefined }) })
  const rows = parcels.data ?? []
  const current = useMemo(() => rows.find((p) => p.id === selected) ?? rows.find((p) => p.status === 'READY_REPACK') ?? null, [rows, selected])

  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'hub'] })
  const s = summary.data

  return (
    <div className="p-4 lg:p-6">
      <AdminTitle
        title="Hub warehouse"
        badge="NEW"
        subtitle="What is on the shelves at the Yaba hub, and what needs to move"
        actions={
          <>
            <Link href={`/admin-print/shelves${rows.length ? `?ids=${rows.slice(0, 60).map((r) => r.id).join(',')}` : ''}`} target="_blank" className={ABTN_OUTLINE}>
              <Printer className="h-4 w-4" /> Print shelf labels
            </Link>
            <button type="button" className={ABTN} onClick={() => setReceiving(true)}>
              <Plus className="h-4 w-4" /> Receive parcel
            </button>
          </>
        }
      />
      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-5">
        <Stat label="Parcels in the hub" value={s?.in_hub ?? '—'} note={s ? `across ${s.zones_used} zone${s.zones_used === 1 ? '' : 's'}` : ' '} />
        <Stat label="Waiting to combine" value={s?.waiting_combine ?? '—'} note="Shop & Ship" />
        <Stat label="Repack queue" value={s?.repack_queue ?? '—'} tone="green" note="ready to repack" />
        <Stat label="Storage fees today" value={s ? naira(s.storage_fees_today) : '—'} tone="orange" note={s ? `${s.past_free_days} parcel${s.past_free_days === 1 ? '' : 's'} past free days` : ' '} />
        <Stat label="Held" value={s?.held ?? '—'} tone="red" note="customs or unpaid" />
      </div>

      <div className="mt-3.5 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
        {(s?.zones ?? []).map((z) => {
          const pct = Math.min(100, Math.round((z.shelves_used / Math.max(1, z.capacity)) * 100))
          return (
            <button key={z.code} type="button" onClick={() => { setQ(z.code + '-'); setView('all') }} className={`${ACARD} px-4 py-4 text-left hover:border-[#3D47F2]/40`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[15px] font-semibold text-[#14202E]">Zone {z.code}</p>
                  <p className="mt-1 text-sm text-[#475467]">{z.name}</p>
                </div>
                <p className="text-xs text-[#5B6675]">{z.shelves_used}/{z.capacity} shelves</p>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#EEF0F5]">
                <div className={`h-full rounded-full ${pct >= 60 ? 'bg-[#F0782B]' : 'bg-[#3D47F2]'}`} style={{ width: `${pct}%` }} />
              </div>
            </button>
          )
        })}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_320px]">
        <section className={`${ACARD} overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <Segmented<View> value={view} onChange={setView} options={[['all', 'All'], ['combine', 'Combine'], ['repack', 'Repack'], ['fees', 'Storage fees'], ['held', 'Held']]} />
            <label className="relative w-full max-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98A2B3]" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ref or shelf" aria-label="Search by reference or shelf" className={`${AINPUT} pl-9`} />
            </label>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-y border-[#E6E8EE] text-left">
                  <th className="px-4 py-3">Ref</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Shelf</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Storage</th>
                  <th className="px-4 py-3"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody>
                {parcels.isLoading && (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-[#5B6675]"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></td></tr>
                )}
                {!parcels.isLoading && rows.length === 0 && (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-[#5B6675]">Nothing here. Parcels appear when you receive them at the hub.</td></tr>
                )}
                {rows.map((p) => (
                  <tr key={p.id} className={`border-b border-[#EEF0F5] last:border-0 ${current?.id === p.id ? 'bg-[#F5F6FF]' : ''}`}>
                    <td className="px-4 py-3 font-semibold text-[#14202E]">{p.ref}</td>
                    <td className="px-4 py-3">
                      <p className="text-[#14202E]">{p.customer_name}</p>
                      <p className="text-xs text-[#5B6675]">{p.description || `${p.pieces} ${p.pieces === 1 ? 'item' : 'items'}`}</p>
                    </td>
                    <td className="px-4 py-3"><span className="rounded-md bg-[#F1F3F7] px-2 py-1 font-mono text-[13px] font-semibold text-[#14202E]">{p.shelf}</span></td>
                    <td className="px-4 py-3"><Chip tone={STATUS[p.status][1]}>{p.status === 'HELD' && p.hold_reason ? p.hold_reason : STATUS[p.status][0]}</Chip></td>
                    <td className="px-4 py-3 text-[#475467]">{storageText(p)}</td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => setSelected(p.id)} className="h-9 rounded-[10px] border border-[#D5D9E2] bg-white px-3 text-sm font-semibold text-[#14202E] hover:bg-[#F7F8FB]">Open</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {current ? (
          <ParcelPanel key={current.id} parcel={current} onSaved={(text) => { setNotice({ kind: 'ok', text }); refresh() }} onError={(text) => setNotice({ kind: 'error', text })} />
        ) : (
          <aside className={`${ACARD} p-5 text-sm text-[#5B6675]`}>Open a parcel to move it, hold it, repack it or release it.</aside>
        )}
      </div>

      {receiving && (
        <ReceiveDialog
          zones={s?.zones.map((z) => [z.code, z.name] as [string, string]) ?? []}
          onClose={() => setReceiving(false)}
          onSaved={(p) => { setReceiving(false); setSelected(p.id); setNotice({ kind: 'ok', text: `${p.ref} received on shelf ${p.shelf}.` }); refresh() }}
        />
      )}
    </div>
  )
}

function ParcelPanel({ parcel: p, onSaved, onError }: { parcel: HubParcel; onSaved: (t: string) => void; onError: (t: string) => void }) {
  const [after, setAfter] = useState(p.status === 'REPACKED' && p.weight_kg ? String(p.weight_kg) : '')
  const [box, setBox] = useState(p.repack_box || 'Medium (50×40×30)')
  const [pieces, setPieces] = useState('1')
  const [shelf, setShelf] = useState(p.shelf)
  const [hold, setHold] = useState(p.hold_reason || '')
  const qc = useQueryClient()

  const save = useMutation({
    mutationFn: (body: Record<string, unknown>) => hubApi.updateParcel(p.id, body),
    onSuccess: (_d, body) => onSaved(body.repack ? `${p.ref} marked repacked.` : body.status === 'RELEASED' ? `${p.ref} released from the hub.` : `${p.ref} updated.`),
    onError: (e) => onError(apiError(e)),
  })
  const photo = useMutation({
    mutationFn: (f: File) => uploadParcelPhoto(p.id, f),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'hub'] }),
    onError: (e) => onError(apiError(e, 'The photo did not upload. Try again.')),
  })

  const before = p.weight_before_kg ?? p.weight_kg
  const saved = before && Number(after) > 0 ? Math.max(0, before - Number(after)) : null
  const repackable = p.status === 'READY_REPACK' || p.status === 'REPACKED' || p.status === 'WAITING_COMBINE' || p.status === 'RECEIVED'

  return (
    <aside className={`${ACARD} self-start overflow-hidden`}>
      <div className="flex items-center justify-between gap-2 border-b border-[#E6E8EE] px-5 py-4">
        <h2 className="text-[17px] font-semibold text-[#14202E]">{repackable ? 'Repack' : 'Parcel'} {p.ref}</h2>
        <Chip tone={STATUS[p.status][1]}>{p.status === 'READY_REPACK' ? 'Ready' : STATUS[p.status][0]}</Chip>
      </div>
      <div className="space-y-4 px-5 py-4 text-sm">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          <div><dt className="text-xs text-[#5B6675]">Before</dt><dd className="text-[#14202E]">{p.pieces} {p.pieces === 1 ? 'box' : 'boxes'}{before ? ` · ${before} kg` : ''}</dd></div>
          <div><dt className="text-xs text-[#5B6675]">After</dt><dd className="text-[#14202E]">{p.status === 'REPACKED' ? `${p.pieces} ${p.pieces === 1 ? 'box' : 'boxes'} · ${p.weight_kg} kg` : after ? `${pieces} box · ${after} kg` : '—'}</dd></div>
          <div><dt className="text-xs text-[#5B6675]">Customer</dt><dd className="text-[#14202E]">{p.customer_name}</dd></div>
          <div><dt className="text-xs text-[#5B6675]">Saving</dt><dd className="font-semibold text-[#1E7A43]">{saved !== null ? `${saved.toFixed(1)} kg` : '—'}</dd></div>
        </dl>

        {repackable && (
          <div className="space-y-3">
            <label className="block">
              <span className="mb-1.5 block font-semibold text-[#14202E]">Weight after repack (kg)</span>
              <input inputMode="decimal" value={after} onChange={(e) => setAfter(e.target.value)} className={AINPUT} />
            </label>
            <div className="grid grid-cols-[1fr_80px] gap-2">
              <label className="block">
                <span className="mb-1.5 block text-xs text-[#5B6675]">Box</span>
                <select value={box} onChange={(e) => setBox(e.target.value)} className={AINPUT}>
                  {['Small (40×30×20)', 'Medium (50×40×30)', 'Large (60×50×40)', 'Extra large (80×60×50)', 'Customer box'].map((b) => <option key={b}>{b}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs text-[#5B6675]">Boxes</span>
                <input inputMode="numeric" value={pieces} onChange={(e) => setPieces(e.target.value)} className={AINPUT} />
              </label>
            </div>
            <div>
              <span className="mb-1.5 block font-semibold text-[#14202E]">Photo</span>
              <label className="flex h-[90px] cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#C8CDD8] bg-[#FAFBFC] text-[#98A2B3] hover:border-[#3D47F2]">
                {photo.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : p.repack_photo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.repack_photo_url} alt={`Repacked ${p.ref}`} className="h-full w-full object-cover" />
                ) : <ImageIcon className="h-6 w-6" aria-label="Add a photo" />}
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && photo.mutate(e.target.files[0])} />
              </label>
            </div>
            <button type="button" className={`${ABTN} w-full`} disabled={save.isPending || !(Number(after) > 0)} onClick={() => save.mutate({ repack: { weight_kg: Number(after), box, pieces: Number(pieces) || 1 } })}>
              {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Mark repacked
            </button>
            <p className="text-xs text-[#5B6675]">The new weight and photo go on the parcel record for billing.</p>
          </div>
        )}

        <div className="space-y-2 border-t border-[#EEF0F5] pt-4">
          <div className="flex gap-2">
            <input value={shelf} onChange={(e) => setShelf(e.target.value.toUpperCase())} aria-label="Shelf" className={AINPUT} />
            <button type="button" className={ABTN_OUTLINE} disabled={shelf === p.shelf || save.isPending} onClick={() => save.mutate({ shelf, zone: shelf[0] })}>Move</button>
          </div>
          {p.status !== 'HELD' ? (
            <div className="flex gap-2">
              <input value={hold} onChange={(e) => setHold(e.target.value)} placeholder="Why hold? e.g. Weight top-up unpaid" aria-label="Hold reason" className={AINPUT} />
              <button type="button" className={ABTN_OUTLINE} disabled={save.isPending} onClick={() => save.mutate({ status: 'HELD', hold_reason: hold || 'Held' })}>Hold</button>
            </div>
          ) : (
            <button type="button" className={`${ABTN_OUTLINE} w-full`} disabled={save.isPending} onClick={() => save.mutate({ status: 'RECEIVED' })}>Remove hold</button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={ABTN_OUTLINE} disabled={save.isPending} onClick={() => save.mutate({ status: p.status === 'WAITING_COMBINE' ? 'READY_REPACK' : 'WAITING_COMBINE' })}>
              {p.status === 'WAITING_COMBINE' ? 'All arrived' : 'Wait to combine'}
            </button>
            <button type="button" className={ABTN_OUTLINE} disabled={save.isPending} onClick={() => { if (window.confirm(`Release ${p.ref} from the hub?`)) save.mutate({ status: 'RELEASED' }) }}>Release</button>
          </div>
          {p.shipment_id && <Link href={`/admin/orders/${p.shipment_id}`} className="block pt-1 text-sm font-semibold text-[#3D47F2]">Open the shipment</Link>}
          {p.shop_order_id && <Link href={`/admin/shop/${p.shop_order_id}`} className="block pt-1 text-sm font-semibold text-[#3D47F2]">Open the Shop & Ship order</Link>}
          {p.freight_quote_id && <Link href={`/admin/freight-quotes/${p.freight_quote_id}`} className="block pt-1 text-sm font-semibold text-[#3D47F2]">Open the freight quote</Link>}
        </div>
      </div>
    </aside>
  )
}

function ReceiveDialog({ zones, onClose, onSaved }: { zones: [string, string][]; onClose: () => void; onSaved: (p: HubParcel) => void }) {
  const [f, setF] = useState({ ref: '', customer_name: '', description: '', pieces: '1', weight_kg: '', zone: zones[0]?.[0] || 'A', shelf: '', status: 'RECEIVED', hold_reason: '', free_days: '14' })
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))
  const save = useMutation({ mutationFn: () => hubApi.receive(f), onSuccess: onSaved })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14202E]/40 p-4" role="dialog" aria-modal="true" aria-labelledby="receive-title">
      <form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="receive-title" className="text-lg font-semibold text-[#14202E]">Receive parcel</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 hover:bg-[#F1F3F7]"><X className="h-5 w-5" /></button>
        </div>
        {save.isError && <Notice kind="error">{apiError(save.error)}</Notice>}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className="mb-1 block text-sm font-medium">Tracking number or reference</span>
            <input autoFocus required value={f.ref} onChange={set('ref')} placeholder="Scan the label, e.g. 5521908844, SS-24118, AL3229" className={AINPUT} />
            <span className="mt-1 block text-xs text-[#5B6675]">We fill the customer and weight from the shipment or order.</span>
          </label>
          <label><span className="mb-1 block text-sm font-medium">Customer (if not found)</span><input value={f.customer_name} onChange={set('customer_name')} className={AINPUT} /></label>
          <label><span className="mb-1 block text-sm font-medium">Contents</span><input value={f.description} onChange={set('description')} placeholder="e.g. 6 cartons" className={AINPUT} /></label>
          <label><span className="mb-1 block text-sm font-medium">Pieces</span><input inputMode="numeric" value={f.pieces} onChange={set('pieces')} className={AINPUT} /></label>
          <label><span className="mb-1 block text-sm font-medium">Weight (kg)</span><input inputMode="decimal" value={f.weight_kg} onChange={set('weight_kg')} className={AINPUT} /></label>
          <label><span className="mb-1 block text-sm font-medium">Zone</span>
            <select value={f.zone} onChange={set('zone')} className={AINPUT}>{zones.map(([c, n]) => <option key={c} value={c}>{c} · {n}</option>)}</select>
          </label>
          <label><span className="mb-1 block text-sm font-medium">Shelf</span><input required value={f.shelf} onChange={set('shelf')} placeholder={`${f.zone}-04`} className={AINPUT} /></label>
          <label><span className="mb-1 block text-sm font-medium">Status</span>
            <select value={f.status} onChange={set('status')} className={AINPUT}>
              <option value="RECEIVED">Received</option>
              <option value="WAITING_COMBINE">Waiting to combine</option>
              <option value="READY_REPACK">Ready to repack</option>
              <option value="AWAITING_TRUCK">Awaiting interstate truck</option>
              <option value="HELD">Held</option>
            </select>
          </label>
          <label><span className="mb-1 block text-sm font-medium">Free storage days</span><input inputMode="numeric" value={f.free_days} onChange={set('free_days')} className={AINPUT} /></label>
          {f.status === 'HELD' && <label className="sm:col-span-2"><span className="mb-1 block text-sm font-medium">Why held</span><input value={f.hold_reason} onChange={set('hold_reason')} placeholder="e.g. Customs or weight top-up unpaid" className={AINPUT} /></label>}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={ABTN_OUTLINE}>Cancel</button>
          <button type="submit" disabled={save.isPending} className={ABTN}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Receive</button>
        </div>
      </form>
    </div>
  )
}
