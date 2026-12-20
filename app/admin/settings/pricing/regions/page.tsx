'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react'
import { ACARD, ABTN, ABTN_OUTLINE, AINPUT, AdminTitle, Notice } from '@/components/admin/ui'
import { errText, pricingAdmin, type Region, type RegionZoneCard } from '@/lib/api/pricing-admin-api'

const NIGERIAN_STATES = ['Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'Federal Capital Territory', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara']
const ZONE_TONE = ['bg-[#EEF0FF] text-[#3D47F2]', 'bg-[#E6F4EC] text-[#1E7A43]', 'bg-[#FFF1E6] text-[#B4470C]', 'bg-[#FDECEA] text-[#B42318]', 'bg-[#F1F3F7] text-[#475467]']

type Notify = (n: { kind: 'ok' | 'error'; text: string }) => void

/** The input style without full width, for inputs that sit in a row. */
const FIELD = AINPUT.replace('w-full ', '')

export default function RegionsPage() {
  const qc = useQueryClient()
  const data = useQuery({ queryKey: ['admin', 'pricing', 'regions'], queryFn: pricingAdmin.regions })
  const [editing, setEditing] = useState<Region | 'new' | null>(null)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const regions = data.data?.regions ?? []
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'pricing'] })

  return (
    <div className="p-4 lg:p-6">
      <div className="flex items-start gap-3">
        <Link href="/admin/settings/pricing" aria-label="Back to pricing overview" className="mt-1 flex h-10 w-10 flex-none items-center justify-center rounded-[10px] border border-[#D5D9E2] bg-white hover:bg-[#F7F8FB]"><ArrowLeft className="h-4 w-4" /></Link>
        <div className="flex-1"><AdminTitle title="Domestic regions" subtitle="Groups of Nigerian states used for interstate prices" actions={<button type="button" className={ABTN} onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add region</button>} /></div>
      </div>
      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}
      {data.isLoading ? <Loader2 className="h-5 w-5 animate-spin text-[#5B6675]" /> : data.isError ? <Notice kind="error">{errText(data.error)}</Notice> : (
        <>
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {regions.map((r, i) => (
              <section key={r.id} className={`${ACARD} p-4`}>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-[16px] font-semibold text-[#14202E]">{r.name}</h2>
                  <button type="button" aria-label={`Edit ${r.name}`} onClick={() => setEditing(r)} className="flex h-9 w-9 flex-none items-center justify-center rounded-[10px] border border-[#D5D9E2] text-[#475467] hover:bg-[#F7F8FB]"><Pencil className="h-3.5 w-3.5" /></button>
                </div>
                <p className="mt-1 text-xs text-[#5B6675]">Region {i + 1} · {r.states.length} state{r.states.length === 1 ? '' : 's'}</p>
                <p className="mt-2 text-sm leading-relaxed text-[#14202E]">{r.states.join(', ') || 'No states yet'}</p>
              </section>
            ))}
            {!regions.length && <p className="text-sm text-[#5B6675]">No regions yet.</p>}
          </div>
          <div className="mt-5 grid items-start gap-5 xl:grid-cols-[1fr_1.15fr]">
            <RegionPairs regions={regions} pairs={data.data?.pairs ?? []} zones={(data.data?.cards ?? []).map((c) => c.zone_code)} onNotice={setNotice} onSaved={refresh} />
            <ZonedPrices cards={data.data?.cards ?? []} onNotice={setNotice} onSaved={refresh} />
          </div>
        </>
      )}
      {editing && <RegionDialog region={editing === 'new' ? null : editing} regions={regions} onClose={() => setEditing(null)} onSaved={(t) => { setEditing(null); setNotice({ kind: 'ok', text: t }); refresh() }} />}
    </div>
  )
}

function RegionPairs({ regions, pairs, zones, onNotice, onSaved }: { regions: Region[]; pairs: { from_region_id: string; to_region_id: string; zone_code: number }[]; zones: number[]; onNotice: Notify; onSaved: () => void }) {
  const [from, setFrom] = useState(regions.find((r) => /lagos/i.test(r.name))?.id ?? regions[0]?.id ?? '')
  const [to, setTo] = useState('')
  const zoneList = zones.length ? zones : [1, 2, 3]
  const current = pairs.find((p) => p.from_region_id === from && p.to_region_id === to)
  const [zone, setZone] = useState('')
  const name = (id: string) => regions.find((r) => r.id === id)?.name ?? '—'
  const save = useMutation({
    mutationFn: () => pricingAdmin.setPair({ from_region_id: from, to_region_id: to, zone_code: zone ? Number(zone) : null }),
    onSuccess: () => { onNotice({ kind: 'ok', text: zone ? `${name(from)} to ${name(to)} now uses zone ${zone} prices.` : `${name(from)} to ${name(to)} no longer has a price zone.` }); onSaved() },
    onError: (e) => onNotice({ kind: 'error', text: errText(e) }),
  })
  const mine = pairs.filter((p) => p.from_region_id === from).sort((a, b) => a.zone_code - b.zone_code)
  const missing = regions.filter((r) => r.id !== from && !pairs.some((p) => p.from_region_id === from && p.to_region_id === r.id))

  return (
    <section className={`${ACARD} overflow-hidden`}>
      <div className="flex items-center justify-between border-b border-[#E6E8EE] px-5 py-4">
        <h2 className="text-[17px] font-semibold text-[#14202E]">Region to region</h2>
        <span className="text-xs text-[#5B6675]">Which price zone applies</span>
      </div>
      <div className="p-5">
        <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (from && to) save.mutate() }}>
          <select aria-label="From region" value={from} onChange={(e) => { setFrom(e.target.value); setZone(String(pairs.find((p) => p.from_region_id === e.target.value && p.to_region_id === to)?.zone_code ?? '')) }} className={`${FIELD} min-w-[120px] flex-1`}>
            {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          <ArrowRight className="h-4 w-4 flex-none text-[#98A2B3]" />
          <select aria-label="To region" value={to} onChange={(e) => { setTo(e.target.value); setZone(String(pairs.find((p) => p.from_region_id === from && p.to_region_id === e.target.value)?.zone_code ?? '')) }} className={`${FIELD} min-w-[120px] flex-1`}>
            <option value="">To region…</option>
            {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          <select aria-label="Price zone" value={zone} onChange={(e) => setZone(e.target.value)} className={`${FIELD} w-[110px] flex-none`}>
            <option value="">No zone</option>
            {zoneList.map((z) => <option key={z} value={z}>Zone {z}</option>)}
          </select>
          <button type="submit" className={ABTN} disabled={!from || !to || save.isPending || zone === String(current?.zone_code ?? '')}>{save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Set'}</button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          {mine.map((p) => (
            <button key={p.to_region_id} type="button" onClick={() => { setTo(p.to_region_id); setZone(String(p.zone_code)) }} className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold ${ZONE_TONE[(p.zone_code - 1) % ZONE_TONE.length]}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-current" /> {name(p.from_region_id)} → {name(p.to_region_id)} · Zone {p.zone_code}
            </button>
          ))}
          {!mine.length && <p className="text-sm text-[#5B6675]">No price zones set from {name(from)} yet.</p>}
        </div>
        {missing.length > 0 && mine.length > 0 && <p className="mt-3 text-xs text-[#B4470C]">No zone yet from {name(from)} to {missing.map((r) => r.name).join(', ')}. Shipments on those routes can&apos;t be priced.</p>}
      </div>
    </section>
  )
}

type PriceRow = { min: string; max: string; prices: Record<number, string> }

function ZonedPrices({ cards, onNotice, onSaved }: { cards: RegionZoneCard[]; onNotice: Notify; onSaved: () => void }) {
  const start = useMemo<PriceRow[]>(() => {
    const keys = new Map<string, PriceRow>()
    for (const c of cards) for (const s of c.slabs) {
      const k = `${s.min_weight}-${s.max_weight}`
      const r = keys.get(k) ?? { min: String(s.min_weight), max: String(s.max_weight), prices: {} }
      r.prices[c.zone_code] = String(s.price)
      keys.set(k, r)
    }
    return [...keys.values()].sort((a, b) => Number(a.min) - Number(b.min))
  }, [cards])
  const [zones, setZones] = useState<number[]>(cards.length ? cards.map((c) => c.zone_code) : [1])
  const [rows, setRows] = useState<PriceRow[]>(start)
  const dirty = JSON.stringify(rows) !== JSON.stringify(start) || zones.length !== cards.length
  const save = useMutation({
    mutationFn: async () => {
      for (const z of zones) {
        const slabs = rows.filter((r) => r.prices[z] !== undefined && r.prices[z] !== '').map((r) => ({ min_weight: Number(r.min), max_weight: Number(r.max), price: Number(r.prices[z]) }))
        if (slabs.length) await pricingAdmin.setRegionZone(z, slabs)
      }
    },
    onSuccess: () => { onNotice({ kind: 'ok', text: 'Zoned prices saved.' }); onSaved() },
    onError: (e) => onNotice({ kind: 'error', text: errText(e) }),
  })
  const set = (i: number, patch: Partial<PriceRow>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)))
  const clean = (v: string) => v.replace(/[^0-9.]/g, '')

  return (
    <section className={`${ACARD} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4">
        <h2 className="text-[17px] font-semibold text-[#14202E]">Zoned prices (₦)</h2>
        <div className="flex gap-2">
          <button type="button" className={ABTN_OUTLINE} onClick={() => setZones((z) => [...z, (z.length ? Math.max(...z) : 0) + 1])}><Plus className="h-4 w-4" /> Add zone</button>
          <button type="button" className={ABTN} disabled={!dirty || save.isPending} onClick={() => save.mutate()}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save prices</button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <thead>
            <tr className="border-y border-[#E6E8EE] text-left">
              <th className="px-4 py-3">Weight</th>
              {zones.map((z) => <th key={z} className="px-3 py-3 text-right">Zone {z}</th>)}
              <th className="w-10 px-2 py-3"><span className="sr-only">Remove</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-[#EEF0F5] last:border-0">
                <td className="whitespace-nowrap px-4 py-2 font-semibold text-[#14202E]">
                  <input aria-label="From kg" value={r.min} onChange={(e) => set(i, { min: clean(e.target.value) })} className="w-12 rounded-[8px] border border-transparent px-1 py-1 text-right hover:border-[#D5D9E2] focus:border-[#3D47F2] focus:outline-none" />–
                  <input aria-label="To kg" value={r.max} onChange={(e) => set(i, { max: clean(e.target.value) })} className="w-12 rounded-[8px] border border-transparent px-1 py-1 hover:border-[#D5D9E2] focus:border-[#3D47F2] focus:outline-none" />kg
                </td>
                {zones.map((z) => (
                  <td key={z} className="px-3 py-2 text-right">
                    <input aria-label={`Zone ${z}, ${r.min} to ${r.max} kg`} inputMode="decimal" value={r.prices[z] ? Number(r.prices[z]).toLocaleString('en-NG') : ''} onChange={(e) => set(i, { prices: { ...r.prices, [z]: clean(e.target.value) } })} className="h-9 w-[100px] rounded-[8px] border border-transparent px-2 text-right hover:border-[#D5D9E2] focus:border-[#3D47F2] focus:outline-none" placeholder="—" />
                  </td>
                ))}
                <td className="px-2 py-2 text-right"><button type="button" aria-label="Remove row" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))} className="rounded-lg p-1.5 text-[#98A2B3] hover:bg-[#FDECEA] hover:text-[#B42318]"><Trash2 className="h-4 w-4" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-[#E6E8EE] px-5 py-3 text-xs text-[#5B6675]">
        <button type="button" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3D47F2]" onClick={() => { const last = rows[rows.length - 1]; setRows([...rows, { min: last ? last.max : '0', max: last ? String(Number(last.max) + 0.5) : '2', prices: {} }]) }}><Plus className="h-4 w-4" /> Add row</button>
        <span>Click a price to change it, then Save prices.</span>
      </div>
    </section>
  )
}

function RegionDialog({ region, regions, onClose, onSaved }: { region: Region | null; regions: Region[]; onClose: () => void; onSaved: (text: string) => void }) {
  const [name, setName] = useState(region?.name ?? '')
  const [states, setStates] = useState<string[]>(region?.states ?? [])
  // Names already saved are kept as they are, even if spelled differently from the list.
  const all = [...new Set([...NIGERIAN_STATES, ...regions.flatMap((r) => r.states)])].sort((a, b) => a.localeCompare(b))
  const owner = (s: string) => regions.find((r) => r.id !== region?.id && r.states.includes(s))?.name
  const save = useMutation({
    mutationFn: () => (region ? pricingAdmin.patchRegion(region.id, { name, states }) : pricingAdmin.createRegion({ name, states })),
    onSuccess: () => onSaved(region ? `${name} saved.` : `${name} added.`),
  })
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14202E]/40 p-4" role="dialog" aria-modal="true" aria-labelledby="region-title">
      <form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 id="region-title" className="text-lg font-semibold text-[#14202E]">{region ? `Edit ${region.name}` : 'Add a region'}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 hover:bg-[#F1F3F7]"><X className="h-5 w-5" /></button>
        </div>
        {save.isError && <div className="mt-3"><Notice kind="error">{errText(save.error)}</Notice></div>}
        <label className="mt-4 block"><span className="mb-1 block text-sm font-medium">Name</span><input required value={name} onChange={(e) => setName(e.target.value)} className={AINPUT} /></label>
        <fieldset className="mt-4">
          <legend className="mb-2 text-sm font-medium">States</legend>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
            {all.map((s) => (
              <label key={s} className="flex items-start gap-2 text-sm">
                <input type="checkbox" className="mt-0.5" checked={states.includes(s)} onChange={(e) => setStates((x) => (e.target.checked ? [...x, s] : x.filter((y) => y !== s)))} />
                <span>{s}{owner(s) && !states.includes(s) && <span className="block text-[11px] text-[#98A2B3]">in {owner(s)}</span>}</span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-[#5B6675]">Ticking a state that is in another region moves it here.</p>
        </fieldset>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={ABTN_OUTLINE}>Cancel</button>
          <button type="submit" disabled={save.isPending || !name.trim() || !states.length} className={ABTN}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save</button>
        </div>
      </form>
    </div>
  )
}
