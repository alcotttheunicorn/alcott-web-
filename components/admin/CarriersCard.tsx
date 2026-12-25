'use client'

import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Check, Copy, ExternalLink, Loader2, Pencil, Plus, RefreshCw, Trash2, X, Zap } from 'lucide-react'
import { ACARD, ABTN, ABTN_OUTLINE, AINPUT, Chip } from '@/components/admin/ui'
import { toast } from '@/components/ui/use-toast'
import { apiMessage, carriersApi, type CarrierLeg, type CarrierOption } from '@/lib/api/carriers-api'

const when = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'

function syncChip(leg: CarrierLeg) {
  if (leg.problem) return <Chip tone="r">{leg.problem}</Chip>
  if (leg.carrier_delivered_at) return <Chip tone="g">Carrier says delivered</Chip>
  if (!leg.automatic) return <Chip tone="n">Updated by staff</Chip>
  if (!leg.auto_sync) return <Chip tone="n">Automatic off</Chip>
  if (leg.sync_status === 'ERROR') return <Chip tone="r">Can&apos;t reach carrier</Chip>
  if (leg.sync_status === 'NOT_FOUND') return <Chip tone="o">Not on carrier&apos;s system yet</Chip>
  return <Chip tone="b">Automatic</Chip>
}

/**
 * Carriers on this shipment: who is moving each leg, the tracking number,
 * automatic updates and one-tap updates. Staff only — the customer's tracking
 * shows every update as Alcott.
 */
export function CarriersCard({ shipmentId, defaultLocation }: { shipmentId: string; defaultLocation?: string }) {
  const qc = useQueryClient()
  const { data: options } = useQuery({ queryKey: ['admin', 'carrier-options'], queryFn: carriersApi.options, staleTime: 10 * 60000 })
  const legsKey = ['admin', 'shipments', shipmentId, 'carriers']
  const { data: legs = [], isLoading } = useQuery({ queryKey: legsKey, queryFn: () => carriersApi.legs(shipmentId) })
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<CarrierLeg | null>(null)
  const [updateFor, setUpdateFor] = useState<string | null>(null) // leg id, or '' for the shipment

  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: legsKey })
    qc.invalidateQueries({ queryKey: ['admin', 'shipments', shipmentId, 'events'] })
    qc.invalidateQueries({ queryKey: ['admin', 'carrier-watch'] })
  }

  const refresh = useMutation({
    mutationFn: (legId: string) => carriersApi.refreshLeg(shipmentId, legId),
    onSuccess: (r) => {
      refreshAll()
      const s = r.sync
      if (s.ok) toast({ title: s.notFound ? 'Not on the carrier’s system yet' : s.added ? `${s.added} new update${s.added === 1 ? '' : 's'} added` : 'No new updates' })
      else toast({ title: 'Could not update', description: s.error })
    },
    onError: (e) => toast({ title: 'Could not update', description: apiMessage(e) }),
  })
  const remove = useMutation({
    mutationFn: (legId: string) => carriersApi.deleteLeg(shipmentId, legId),
    onSuccess: () => { refreshAll(); toast({ title: 'Carrier removed', description: 'Updates already added stay on the timeline.' }) },
    onError: (e) => toast({ title: 'Could not remove', description: apiMessage(e) }),
  })
  const clearProblem = useMutation({
    mutationFn: (legId: string) => carriersApi.updateLeg(shipmentId, legId, { clear_problem: true }),
    onSuccess: refreshAll,
  })

  const openSite = async (leg: CarrierLeg) => {
    try {
      await navigator.clipboard.writeText(leg.tracking_display)
      toast({ title: 'Tracking number copied', description: 'Paste it on the carrier’s page if it isn’t filled in.' })
    } catch {
      // Copy is a convenience; the site still opens.
    }
    if (leg.site_url) window.open(leg.site_url, '_blank', 'noopener,noreferrer')
  }

  const connections = options?.connections
  const anyAuto = connections && Object.values(connections).some(Boolean)

  return (
    <section className={`${ACARD} overflow-hidden`} aria-labelledby="carriers-title">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E8EE] px-5 py-4">
        <div>
          <h2 id="carriers-title" className="text-[17px] font-semibold text-[#14202E]">Carriers</h2>
          <p className="text-xs text-[#5B6675]">Staff only. The customer sees every update as Alcott, with no carrier name or number.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className={ABTN_OUTLINE} onClick={() => setUpdateFor('')}>Add update</button>
          <button type="button" className={ABTN} onClick={() => { setEditing(null); setAdding(true) }}><Plus className="h-4 w-4" /> Add carrier</button>
        </div>
      </div>

      {isLoading && <div className="px-5 py-8 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-[#5B6675]" /></div>}
      {!isLoading && !legs.length && !adding && (
        <p className="px-5 py-6 text-sm text-[#5B6675]">
          No carrier yet. Add the carrier and its tracking number{anyAuto ? '; DHL, FedEx and UPS updates come in by themselves when connected.' : '. Airline AWBs are recognised from the first three digits.'}
        </p>
      )}

      <ul className="divide-y divide-[#EEF0F5]">
        {legs.map((leg) => (
          <li key={leg.id} className="px-5 py-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6675]">Leg {leg.position}{leg.note ? ` · ${leg.note}` : ''}</p>
                <p className="mt-0.5 font-semibold text-[#14202E]">{leg.carrier_label}</p>
                <p className="flex items-center gap-2 font-mono text-sm text-[#14202E]">
                  {leg.tracking_display}
                  {leg.awb_check_ok === false && <span className="font-sans text-xs text-[#B4470C]">AWB check digit doesn&apos;t match. Check the number.</span>}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {syncChip(leg)}
              </div>
            </div>

            <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
              <div className="flex gap-2"><dt className="text-[#5B6675]">Carrier says</dt><dd className="truncate text-[#14202E]">{leg.carrier_status || '—'}</dd></div>
              <div className="flex gap-2"><dt className="text-[#5B6675]">Last update</dt><dd className="text-[#14202E]">{when(leg.last_event_at)}</dd></div>
              {leg.automatic && <div className="flex gap-2"><dt className="text-[#5B6675]">Last checked</dt><dd className="text-[#14202E]">{when(leg.last_synced_at)}</dd></div>}
              {leg.last_error && <div className="flex gap-2 sm:col-span-2"><dt className="text-[#5B6675]">Note</dt><dd className="text-[#B4470C]">{leg.last_error}</dd></div>}
            </dl>

            {leg.carrier_delivered_at && (
              <p className="mt-3 rounded-xl bg-[#E6F4EC] px-3 py-2 text-sm text-[#1E6B3C]">
                The carrier reported this leg delivered on {when(leg.carrier_delivered_at)}. If this is the last leg, mark the order delivered so the customer gets the delivery email.
              </p>
            )}
            {leg.problem && (
              <p className="mt-3 flex items-start gap-2 rounded-xl bg-[#FDECEA] px-3 py-2 text-sm text-[#B42318]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> <span className="flex-1">{leg.problem} since {when(leg.problem_at)}. Shows on Delivery promises until cleared.</span>
                <button type="button" onClick={() => clearProblem.mutate(leg.id)} className="font-semibold underline underline-offset-2">Clear</button>
              </p>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              {leg.automatic && (
                <button type="button" className={ABTN_OUTLINE} disabled={refresh.isPending} onClick={() => refresh.mutate(leg.id)}>
                  <RefreshCw className={`h-4 w-4 ${refresh.isPending && refresh.variables === leg.id ? 'animate-spin' : ''}`} /> Refresh now
                </button>
              )}
              {leg.site_url && (
                <button type="button" className={ABTN_OUTLINE} onClick={() => openSite(leg)}>
                  <ExternalLink className="h-4 w-4" /> Open carrier tracking
                </button>
              )}
              {!leg.site_url && (
                <button type="button" className={ABTN_OUTLINE} onClick={() => navigator.clipboard?.writeText(leg.tracking_display).then(() => toast({ title: 'Tracking number copied' })).catch(() => undefined)}>
                  <Copy className="h-4 w-4" /> Copy number
                </button>
              )}
              <button type="button" className={ABTN_OUTLINE} onClick={() => setUpdateFor(leg.id)}>Add update</button>
              <button type="button" aria-label="Edit carrier" className={ABTN_OUTLINE} onClick={() => { setAdding(false); setEditing(leg) }}><Pencil className="h-4 w-4" /></button>
              <button
                type="button"
                aria-label="Remove carrier"
                className={ABTN_OUTLINE}
                disabled={remove.isPending}
                onClick={() => { if (window.confirm(`Remove ${leg.carrier_label} ${leg.tracking_display} from this shipment? Updates already added stay.`)) remove.mutate(leg.id) }}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      {(adding || editing) && options && (
        <LegForm
          shipmentId={shipmentId}
          carriers={options.carriers}
          leg={editing}
          nextPosition={legs.length + 1}
          onClose={() => { setAdding(false); setEditing(null) }}
          onSaved={refreshAll}
        />
      )}

      {updateFor !== null && options && (
        <QuickUpdate
          shipmentId={shipmentId}
          legs={legs}
          legId={updateFor || undefined}
          templates={options.templates}
          defaultLocation={defaultLocation}
          onClose={() => setUpdateFor(null)}
          onSaved={refreshAll}
        />
      )}

      {connections && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#E6E8EE] bg-[#F8F9FC] px-5 py-3 text-xs text-[#5B6675]">
          <Zap className="h-3.5 w-3.5" /> Automatic updates:
          {(['DHL', 'FEDEX', 'UPS'] as const).map((c) => (
            <span key={c} className={connections[c] ? 'font-semibold text-[#1E6B3C]' : ''}>{c === 'FEDEX' ? 'FedEx' : c} {connections[c] ? 'on' : 'off'}</span>
          ))}
          <span>· Airlines: staff updates and carrier emails</span>
        </p>
      )}
    </section>
  )
}

function LegForm({
  shipmentId, carriers, leg, nextPosition, onClose, onSaved,
}: {
  shipmentId: string
  carriers: CarrierOption[]
  leg: CarrierLeg | null
  nextPosition: number
  onClose: () => void
  onSaved: () => void
}) {
  const [number, setNumber] = useState(leg?.tracking_display ?? '')
  const [carrier, setCarrier] = useState(leg?.carrier ?? '')
  const [carrierName, setCarrierName] = useState(leg?.carrier_name ?? '')
  const [note, setNote] = useState(leg?.note ?? '')
  const [position, setPosition] = useState(String(leg?.position ?? nextPosition))
  const [autoSync, setAutoSync] = useState(leg?.auto_sync ?? true)
  const [picked, setPicked] = useState(Boolean(leg))
  const [hint, setHint] = useState<string | null>(null)

  // Guess the carrier from the number until staff choose one themselves.
  useEffect(() => {
    if (picked) return
    const n = number.replace(/[\s-]/g, '')
    if (n.length < 10) { setHint(null); return }
    const t = window.setTimeout(() => {
      carriersApi.detect(n).then((r) => {
        if (r.carrier) {
          setCarrier(r.carrier)
          const name = carriers.find((c) => c.code === r.carrier)?.name
          setHint(r.awb_check_ok === false ? `Looks like ${name}, but the AWB check digit doesn't match` : `Looks like ${name}`)
        } else setHint(null)
      }).catch(() => setHint(null))
    }, 350)
    return () => window.clearTimeout(t)
  }, [number, picked, carriers])

  const chosen = carriers.find((c) => c.code === carrier)
  const save = useMutation({
    mutationFn: () => {
      const body = { carrier, carrier_name: carrier === 'OTHER' ? carrierName : null, tracking_number: number, note: note || null, position: Number(position) || 1, auto_sync: autoSync }
      return leg ? carriersApi.updateLeg(shipmentId, leg.id, body).then(() => null) : carriersApi.addLeg(shipmentId, body).then((r) => r.sync)
    },
    onSuccess: (sync) => {
      onSaved()
      onClose()
      if (sync && sync.ok && sync.added) toast({ title: 'Carrier added', description: `${sync.added} update${sync.added === 1 ? '' : 's'} read from the carrier.` })
      else if (sync && !sync.ok && !sync.manual) toast({ title: 'Carrier added', description: sync.error })
      else toast({ title: leg ? 'Carrier updated' : 'Carrier added' })
    },
    onError: (e) => toast({ title: 'Could not save', description: apiMessage(e) }),
  })

  const groups = useMemo(() => [
    ['Couriers', carriers.filter((c) => c.kind === 'COURIER')],
    ['Airlines', carriers.filter((c) => c.kind === 'AIRLINE')],
    ['Other', carriers.filter((c) => c.kind === 'OTHER')],
  ] as const, [carriers])

  return (
    <form
      className="space-y-3 border-t border-[#E6E8EE] bg-[#F8F9FC] px-5 py-4"
      onSubmit={(e) => { e.preventDefault(); save.mutate() }}
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-[#14202E]">{leg ? 'Edit carrier' : 'Add carrier'}</h3>
        <button type="button" onClick={onClose} aria-label="Close"><X className="h-4 w-4" /></button>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1.2fr_1fr_90px]">
        <label className="text-xs font-semibold text-[#5B6675]">Tracking number or AWB
          <input className={`${AINPUT} mt-1 font-mono`} value={number} onChange={(e) => setNumber(e.target.value)} placeholder="235-12345675 or 1234567890" required />
          {hint && <span className="mt-1 block font-normal text-[#3D47F2]">{hint}</span>}
        </label>
        <label className="text-xs font-semibold text-[#5B6675]">Carrier
          <select className={`${AINPUT} mt-1`} value={carrier} onChange={(e) => { setCarrier(e.target.value); setPicked(true) }} required>
            <option value="">Choose…</option>
            {groups.map(([label, list]) => (
              <optgroup key={label} label={label}>
                {list.map((c) => <option key={c.code} value={c.code}>{c.name}{c.awb ? ` (${c.awb})` : ''}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="text-xs font-semibold text-[#5B6675]">Leg
          <input className={`${AINPUT} mt-1`} type="number" min={1} max={9} value={position} onChange={(e) => setPosition(e.target.value)} />
        </label>
      </div>
      {carrier === 'OTHER' && (
        <label className="block text-xs font-semibold text-[#5B6675]">Carrier name
          <input className={`${AINPUT} mt-1`} value={carrierName} onChange={(e) => setCarrierName(e.target.value)} required />
        </label>
      )}
      <label className="block text-xs font-semibold text-[#5B6675]">Note <span className="font-normal">(optional, staff only)</span>
        <input className={`${AINPUT} mt-1`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Lagos to London, or Local delivery" />
      </label>
      {chosen?.automatic && (
        <label className="flex items-center gap-2 text-sm text-[#14202E]">
          <input type="checkbox" checked={autoSync} onChange={(e) => setAutoSync(e.target.checked)} /> Read updates from {chosen.name} automatically
        </label>
      )}
      {chosen && !chosen.automatic && chosen.kind !== 'OTHER' && (
        <p className="text-xs text-[#5B6675]">{chosen.name} updates are added by staff, or from the carrier&apos;s status emails when the shared inbox is connected.</p>
      )}
      <div className="flex gap-2">
        <button type="submit" className={ABTN} disabled={save.isPending}>{save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {leg ? 'Save' : 'Add carrier'}</button>
        <button type="button" className={ABTN_OUTLINE} onClick={onClose}>Cancel</button>
      </div>
    </form>
  )
}

function QuickUpdate({
  shipmentId, legs, legId, templates, defaultLocation, onClose, onSaved,
}: {
  shipmentId: string
  legs: CarrierLeg[]
  legId?: string
  templates: { key: string; name: string; problem: boolean }[]
  defaultLocation?: string
  onClose: () => void
  onSaved: () => void
}) {
  const [template, setTemplate] = useState('')
  const [location, setLocation] = useState(defaultLocation ?? '')
  const [timestamp, setTimestamp] = useState('')
  const [leg, setLeg] = useState(legId ?? '')

  const save = useMutation({
    mutationFn: () => carriersApi.quickEvent(shipmentId, {
      template,
      location,
      ...(timestamp ? { timestamp: new Date(timestamp).toISOString() } : {}),
      ...(leg ? { leg_id: leg } : {}),
    }),
    onSuccess: () => { onSaved(); onClose(); toast({ title: 'Update added', description: 'The customer sees it on their tracking.' }) },
    onError: (e) => toast({ title: 'Could not add', description: apiMessage(e) }),
  })

  return (
    <form className="space-y-3 border-t border-[#E6E8EE] bg-[#F8F9FC] px-5 py-4" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-[#14202E]">Add update</h3>
        <button type="button" onClick={onClose} aria-label="Close"><X className="h-4 w-4" /></button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {templates.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTemplate(t.key)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${template === t.key ? 'border-[#3D47F2] bg-[#3D47F2] text-white' : t.problem ? 'border-[#F5C2BE] bg-white text-[#B42318] hover:bg-[#FDECEA]' : 'border-[#D5D9E2] bg-white text-[#14202E] hover:bg-[#F7F8FB]'}`}
          >
            {t.name}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-xs font-semibold text-[#5B6675] sm:col-span-1">Where
          <input className={`${AINPUT} mt-1`} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Istanbul, TR" required />
        </label>
        <label className="text-xs font-semibold text-[#5B6675]">When <span className="font-normal">(blank = now)</span>
          <input className={`${AINPUT} mt-1`} type="datetime-local" value={timestamp} onChange={(e) => setTimestamp(e.target.value)} />
        </label>
        {legs.length > 0 && (
          <label className="text-xs font-semibold text-[#5B6675]">Carrier leg
            <select className={`${AINPUT} mt-1`} value={leg} onChange={(e) => setLeg(e.target.value)}>
              <option value="">Not for a carrier</option>
              {legs.map((l) => <option key={l.id} value={l.id}>Leg {l.position}: {l.carrier_label}</option>)}
            </select>
          </label>
        )}
      </div>
      <div className="flex gap-2">
        <button type="submit" className={ABTN} disabled={!template || save.isPending}>{save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Add update</button>
        <button type="button" className={ABTN_OUTLINE} onClick={onClose}>Cancel</button>
      </div>
      <p className="text-xs text-[#5B6675]">Problem updates (in red) on a carrier leg also flag the shipment on Delivery promises.</p>
    </form>
  )
}
