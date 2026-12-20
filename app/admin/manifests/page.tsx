'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Download, Loader2, Plane, Plus, ScanLine, Ship, Trash2, Truck, X } from 'lucide-react'
import { ACARD, ABTN, ABTN_OUTLINE, AINPUT, AdminTitle, Chip, Notice, Segmented } from '@/components/admin/ui'
import { apiError, hubApi, shortDateTime, type Manifest, type ManifestMode, type ManifestStatus } from '@/lib/api/hub-api'

const MODE_ICON = { AIR: Plane, SEA: Ship, ROAD: Truck }
const MODE_LABEL = { AIR: 'Air', SEA: 'Sea', ROAD: 'Road' }
const DOC_LABEL = { AIR: 'MAWB', SEA: 'B/L', ROAD: 'Waybill' }

function statusChip(m: Manifest) {
  const map: Record<ManifestStatus, [string, 'b' | 'g' | 'o' | 'r' | 'n']> = {
    OPEN: [m.closes_at ? `Closing ${new Date(m.closes_at).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' })}` : 'Open', 'o'],
    CLOSED: ['Closed · with carrier', 'b'],
    DEPARTED: [m.mode === 'SEA' ? `At sea${m.eta ? ` · ETA ${new Date(m.eta).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : ''}` : 'Departed', 'b'],
    ARRIVED: ['Arrived · in customs', 'g'],
    CLEARED: ['Cleared', 'n'],
  }
  const [t, tone] = map[m.status]
  return <Chip tone={tone}>{t}</Chip>
}

type ModeTab = 'all' | 'AIR' | 'SEA'
type StatusTab = 'open' | 'transit' | 'closed'

export default function ManifestsPage() {
  const [mode, setMode] = useState<ModeTab>('all')
  const [status, setStatus] = useState<StatusTab>('open')
  const [selected, setSelected] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  const list = useQuery({ queryKey: ['admin', 'manifests', mode, status], queryFn: () => hubApi.manifests({ mode: mode === 'all' ? undefined : mode, status }) })
  const rows = list.data ?? []
  const currentId = selected && rows.some((r) => r.id === selected) ? selected : rows[0]?.id
  const current = useQuery({ queryKey: ['admin', 'manifest', currentId], queryFn: () => hubApi.manifest(currentId!), enabled: !!currentId })

  return (
    <div className="p-4 lg:p-6">
      <AdminTitle
        title="Manifests"
        badge="NEW"
        subtitle="Everything on each flight or container: master and house air waybills, bills of lading"
        actions={
          <>
            <button type="button" className={ABTN_OUTLINE} disabled={!current.data} onClick={() => current.data && hubApi.exportCsv(current.data).catch((e) => setNotice({ kind: 'error', text: apiError(e) }))}>
              <Download className="h-4 w-4" /> Export for customs
            </button>
            <button type="button" className={ABTN} onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> New manifest</button>
          </>
        }
      />
      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}

      <section className={`${ACARD} overflow-hidden`}>
        <div className="flex flex-wrap gap-3 p-4">
          <Segmented<ModeTab> value={mode} onChange={setMode} options={[['all', 'All'], ['AIR', 'Air'], ['SEA', 'Sea']]} />
          <Segmented<StatusTab> value={status} onChange={setStatus} options={[['open', 'Open'], ['transit', 'In transit'], ['closed', 'Closed']]} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-y border-[#E6E8EE] text-left">
                <th className="px-4 py-3">Manifest</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Route and carrier</th>
                <th className="px-4 py-3">Master document</th>
                <th className="px-4 py-3">Contents</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {list.isLoading && <tr><td colSpan={6} className="px-4 py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-[#5B6675]" /></td></tr>}
              {!list.isLoading && !rows.length && <tr><td colSpan={6} className="px-4 py-10 text-center text-[#5B6675]">No manifests here yet.</td></tr>}
              {rows.map((m) => {
                const Icon = MODE_ICON[m.mode]
                return (
                  <tr key={m.id} onClick={() => setSelected(m.id)} className={`cursor-pointer border-b border-[#EEF0F5] last:border-0 hover:bg-[#F7F8FB] ${currentId === m.id ? 'bg-[#F0F1FF]' : ''}`}>
                    <td className="px-4 py-3.5 font-semibold text-[#14202E]">
                      <button type="button" onClick={() => setSelected(m.id)} className="font-semibold">{m.ref}</button>
                    </td>
                    <td className={`px-4 py-3.5 font-semibold ${m.mode === 'SEA' ? 'text-[#1E7A43]' : 'text-[#3D47F2]'}`}><span className="inline-flex items-center gap-1.5"><Icon className="h-4 w-4" /> {MODE_LABEL[m.mode]}</span></td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#14202E]">{m.origin} → {m.destination}</p>
                      <p className="text-xs text-[#5B6675]">{m.carrier}{m.voyage ? ` ${m.voyage}` : ''}</p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[13px] text-[#475467]">{m.master_doc ? `${DOC_LABEL[m.mode]} ${m.master_doc}` : '—'}</td>
                    <td className="px-4 py-3.5 text-[#475467]">{m.equipment ? `${m.equipment} · ` : ''}{m.hawb_count} {m.mode === 'SEA' ? 'shippers' : 'HAWB'} · {m.weight_kg} kg</td>
                    <td className="px-4 py-3.5">{statusChip(m)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {current.data && <ManifestDetail key={current.data.id} m={current.data} onNotice={setNotice} />}
      {creating && <NewManifest onClose={() => setCreating(false)} onSaved={(m) => { setCreating(false); setStatus('open'); setSelected(m.id); setNotice({ kind: 'ok', text: `${m.ref} created. Add shipments by scanning their AWB.` }) }} />}
    </div>
  )
}

function ManifestDetail({ m, onNotice }: { m: Manifest; onNotice: (n: { kind: 'ok' | 'error'; text: string }) => void }) {
  const qc = useQueryClient()
  const [code, setCode] = useState('')
  const [mode, setMode] = useState<'add' | 'scan'>('add')
  const [showAll, setShowAll] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const items = m.items ?? []
  const c = m.checklist
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'manifest'] }).then(() => qc.invalidateQueries({ queryKey: ['admin', 'manifests'] }))

  const add = useMutation({
    mutationFn: () => (mode === 'add' ? hubApi.addItem(m.id, { hawb: code.trim(), scanned: true }) : hubApi.scan(m.id, code.trim())),
    onSuccess: () => { setCode(''); refresh(); input.current?.focus() },
    onError: (e) => onNotice({ kind: 'error', text: apiError(e) }),
  })
  const item = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) => hubApi.updateItem(m.id, id, body),
    onSuccess: refresh,
    onError: (e) => onNotice({ kind: 'error', text: apiError(e) }),
  })
  const status = useMutation({
    mutationFn: (s: ManifestStatus) => hubApi.updateManifest(m.id, { status: s }),
    onSuccess: (_d, s) => { refresh(); onNotice({ kind: 'ok', text: s === 'CLOSED' ? `${m.ref} closed. Send the export to the ${m.mode === 'SEA' ? 'shipping line' : 'airline'}.` : `${m.ref} updated.` }) },
    onError: (e) => onNotice({ kind: 'error', text: apiError(e) }),
  })
  useEffect(() => { if (m.status === 'OPEN') input.current?.focus() }, [m.status])

  const shown = showAll ? items : items.slice(0, 8)
  const next: Partial<Record<ManifestStatus, [ManifestStatus, string]>> = {
    OPEN: ['CLOSED', `Close and send to ${m.mode === 'SEA' ? 'shipping line' : m.mode === 'ROAD' ? 'haulier' : 'airline'}`],
    CLOSED: ['DEPARTED', m.mode === 'SEA' ? 'Mark sailed' : 'Mark departed'],
    DEPARTED: ['ARRIVED', 'Mark arrived'],
    ARRIVED: ['CLEARED', 'Mark cleared'],
  }
  const step = next[m.status]

  return (
    <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_340px]">
      <section className={`${ACARD} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E8EE] px-5 py-4">
          <h2 className="text-[17px] font-semibold text-[#14202E]">{m.ref} · {m.origin} to {m.destination} · {items.length} house {m.mode === 'SEA' ? 'bills' : 'air waybills'}</h2>
          {m.status === 'OPEN' && (
            <form onSubmit={(e) => { e.preventDefault(); if (code.trim()) add.mutate() }} className="flex gap-2">
              <select aria-label="Add or scan" value={mode} onChange={(e) => setMode(e.target.value as 'add' | 'scan')} className={`${AINPUT} w-[110px]`}>
                <option value="add">Add</option>
                <option value="scan">Scan</option>
              </select>
              <input ref={input} value={code} onChange={(e) => setCode(e.target.value)} placeholder="AWB / tracking number" aria-label="AWB or tracking number" className={`${AINPUT} w-[190px]`} />
              <button type="submit" className={ABTN} disabled={add.isPending || !code.trim()}>
                {add.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === 'add' ? <Plus className="h-4 w-4" /> : <ScanLine className="h-4 w-4" />}
                {mode === 'add' ? 'Add shipment' : 'Scan'}
              </button>
            </form>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-[#E6E8EE] text-left">
                <th className="px-4 py-3">House AWB</th>
                <th className="px-4 py-3">Receiver</th>
                <th className="px-4 py-3 text-right">Weight</th>
                <th className="px-4 py-3">Contents</th>
                <th className="px-4 py-3">Scan</th>
                <th className="px-2 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {!items.length && <tr><td colSpan={6} className="px-4 py-8 text-center text-[#5B6675]">No shipments yet. Type or scan an Alcott AWB above.</td></tr>}
              {shown.map((i) => (
                <tr key={i.id} className="border-b border-[#EEF0F5] last:border-0">
                  <td className="px-4 py-3 font-mono text-[13px] font-semibold text-[#14202E]">HAWB {i.hawb}</td>
                  <td className="px-4 py-3"><p className="text-[#14202E]">{i.receiver}</p><p className="text-xs text-[#5B6675]">{i.destination || ''}</p></td>
                  <td className="px-4 py-3 text-right text-[#14202E]">{i.weight_kg} kg</td>
                  <td className="px-4 py-3 text-[#475467]">
                    {i.contents || '—'}
                    {i.dangerous && <span className="ml-2 rounded bg-[#FDECEA] px-1.5 py-0.5 text-[11px] font-bold text-[#B42318]">DG</span>}
                  </td>
                  <td className="px-4 py-3">{i.scanned_at ? <Chip tone="g">Scanned</Chip> : <Chip tone="o">Not scanned</Chip>}</td>
                  <td className="px-2 py-3 text-right">
                    {m.status === 'OPEN' && (
                      <div className="flex justify-end gap-1">
                        <button type="button" title={i.dangerous ? 'Not dangerous goods' : 'Mark dangerous goods'} onClick={() => item.mutate({ id: i.id, body: { dangerous: !i.dangerous } })} className="h-8 rounded-lg px-2 text-xs font-semibold text-[#475467] hover:bg-[#F1F3F7]">DG</button>
                        <button type="button" aria-label={`Remove ${i.hawb}`} onClick={() => window.confirm(`Take ${i.hawb} off ${m.ref}?`) && item.mutate({ id: i.id, body: { remove: true } })} className="h-8 rounded-lg px-2 text-[#98A2B3] hover:bg-[#FDECEA] hover:text-[#B42318]"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {items.length > 8 && (
          <button type="button" onClick={() => setShowAll((x) => !x)} className="w-full border-t border-[#E6E8EE] px-5 py-3 text-left text-sm text-[#475467] hover:bg-[#F7F8FB]">
            {showAll ? 'Show fewer' : `Showing 8 of ${items.length} · show all`}
          </button>
        )}
      </section>

      <aside className={`${ACARD} self-start p-5`}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[17px] font-semibold text-[#14202E]">{m.status === 'OPEN' ? 'Before closing' : 'Manifest'}</h2>
          {statusChip(m)}
        </div>
        <ul className="mt-4 space-y-2.5 border-t border-[#EEF0F5] pt-4 text-sm text-[#14202E]">
          <Check2 ok={!!c?.all_scanned}>{c?.all_scanned ? `All ${c.total} parcels scanned at hub` : `${c?.scanned ?? 0} of ${c?.total ?? 0} parcels scanned at hub`}</Check2>
          <Check2 ok>{c?.dangerous ? `Dangerous goods declared (${c.dangerous})` : 'No dangerous goods declared'}</Check2>
          <Check2 ok={!!m.master_doc}>{m.master_doc ? `${DOC_LABEL[m.mode]} ${m.master_doc}` : `${DOC_LABEL[m.mode]} number not added yet`}</Check2>
          <Check2 ok={!!(m.bookings && m.bookings.length)}>{m.bookings?.length ? `Booked: ${m.bookings.map((b) => b.ref).join(', ')}` : 'No carrier booking linked'}</Check2>
        </ul>
        <dl className="mt-4 space-y-1 border-t border-[#EEF0F5] pt-3 text-sm">
          <div className="flex justify-between"><dt className="text-[#5B6675]">Pieces</dt><dd className="font-semibold">{c?.pieces ?? 0}</dd></div>
          <div className="flex justify-between"><dt className="text-[#5B6675]">Gross weight</dt><dd className="font-semibold">{c?.gross_kg ?? 0} kg</dd></div>
          {c?.chargeable_kg !== null && c?.chargeable_kg !== undefined && <div className="flex justify-between"><dt className="text-[#5B6675]">Chargeable</dt><dd className="font-semibold">{c.chargeable_kg} kg</dd></div>}
          <div className="flex justify-between"><dt className="text-[#5B6675]">{m.mode === 'SEA' ? 'Sails' : 'Departs'}</dt><dd>{shortDateTime(m.departs_at)}</dd></div>
        </dl>
        <MasterDocField m={m} onNotice={onNotice} />
        {step && (
          <button type="button" className={`${ABTN} mt-4 w-full`} disabled={status.isPending || (m.status === 'OPEN' && !c?.all_scanned)} onClick={() => status.mutate(step[0])}>
            {status.isPending && <Loader2 className="h-4 w-4 animate-spin" />} {step[1]}
          </button>
        )}
        {m.status === 'CLOSED' && <button type="button" className={`${ABTN_OUTLINE} mt-2 w-full`} onClick={() => status.mutate('OPEN')}>Reopen</button>}
        {m.status === 'OPEN' && !c?.all_scanned && !!c?.total && <p className="mt-2 text-xs text-[#5B6675]">Scan every parcel before closing.</p>}
      </aside>
    </div>
  )
}

function Check2({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      {ok ? <Check className="mt-0.5 h-4 w-4 flex-none text-[#1E7A43]" /> : <X className="mt-0.5 h-4 w-4 flex-none text-[#B42318]" />}
      <span>{children}</span>
    </li>
  )
}

function MasterDocField({ m, onNotice }: { m: Manifest; onNotice: (n: { kind: 'ok' | 'error'; text: string }) => void }) {
  const qc = useQueryClient()
  const [v, setV] = useState(m.master_doc || '')
  const save = useMutation({
    mutationFn: () => hubApi.updateManifest(m.id, { master_doc: v }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'manifest'] }),
    onError: (e) => onNotice({ kind: 'error', text: apiError(e) }),
  })
  if (m.master_doc && v === m.master_doc) return null
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="mt-3 flex gap-2">
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder={`${DOC_LABEL[m.mode]} number`} aria-label={`${DOC_LABEL[m.mode]} number`} className={AINPUT} />
      <button type="submit" className={ABTN_OUTLINE} disabled={!v.trim() || save.isPending}>Save</button>
    </form>
  )
}

function NewManifest({ onClose, onSaved }: { onClose: () => void; onSaved: (m: Manifest) => void }) {
  const qc = useQueryClient()
  const [f, setF] = useState({ mode: 'AIR' as ManifestMode, origin: 'LOS', destination: '', carrier: '', voyage: '', master_doc: '', equipment: '', departs_at: '', closes_at: '', eta: '' })
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))
  const save = useMutation({
    mutationFn: () => hubApi.createManifest({ ...f, departs_at: f.departs_at || null, closes_at: f.closes_at || null, eta: f.eta || null }),
    onSuccess: (m) => { qc.invalidateQueries({ queryKey: ['admin', 'manifests'] }); onSaved(m) },
  })
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14202E]/40 p-4" role="dialog" aria-modal="true" aria-labelledby="mf-title">
      <form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="mf-title" className="text-lg font-semibold">New manifest</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 hover:bg-[#F1F3F7]"><X className="h-5 w-5" /></button>
        </div>
        {save.isError && <Notice kind="error">{apiError(save.error)}</Notice>}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className="mb-1 block text-sm font-medium">Mode</span>
            <Segmented<ManifestMode> value={f.mode} onChange={(mode) => setF((x) => ({ ...x, mode }))} options={[['AIR', 'Air'], ['SEA', 'Sea'], ['ROAD', 'Road']]} />
          </label>
          <label><span className="mb-1 block text-sm font-medium">From</span><input required value={f.origin} onChange={set('origin')} placeholder="LOS" className={AINPUT} /></label>
          <label><span className="mb-1 block text-sm font-medium">To</span><input required value={f.destination} onChange={set('destination')} placeholder={f.mode === 'SEA' ? 'Tin Can' : 'LHR'} className={AINPUT} /></label>
          <label><span className="mb-1 block text-sm font-medium">{f.mode === 'SEA' ? 'Shipping line' : f.mode === 'ROAD' ? 'Haulier' : 'Airline'}</span><input required value={f.carrier} onChange={set('carrier')} className={AINPUT} /></label>
          <label><span className="mb-1 block text-sm font-medium">{f.mode === 'SEA' ? 'Vessel / voyage' : f.mode === 'ROAD' ? 'Truck' : 'Flight'}</span><input value={f.voyage} onChange={set('voyage')} className={AINPUT} /></label>
          <label><span className="mb-1 block text-sm font-medium">{DOC_LABEL[f.mode]} number</span><input value={f.master_doc} onChange={set('master_doc')} className={AINPUT} /></label>
          {f.mode === 'SEA' && <label><span className="mb-1 block text-sm font-medium">Container</span><input value={f.equipment} onChange={set('equipment')} placeholder="1 × 40HQ" className={AINPUT} /></label>}
          <label><span className="mb-1 block text-sm font-medium">Cut-off</span><input type="datetime-local" value={f.closes_at} onChange={set('closes_at')} className={AINPUT} /></label>
          <label><span className="mb-1 block text-sm font-medium">Departs</span><input type="datetime-local" value={f.departs_at} onChange={set('departs_at')} className={AINPUT} /></label>
          <label><span className="mb-1 block text-sm font-medium">ETA</span><input type="date" value={f.eta} onChange={set('eta')} className={AINPUT} /></label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={ABTN_OUTLINE}>Cancel</button>
          <button type="submit" disabled={save.isPending} className={ABTN}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Create manifest</button>
        </div>
      </form>
    </div>
  )
}
