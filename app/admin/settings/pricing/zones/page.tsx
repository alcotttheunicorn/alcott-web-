'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Loader2, Plus, Trash2, Upload, X } from 'lucide-react'
import { ACARD, ABTN, ABTN_OUTLINE, AINPUT, AdminTitle, Notice } from '@/components/admin/ui'
import { countryName, errText, pricingAdmin, type Slab, type Zone } from '@/lib/api/pricing-admin-api'

type Row = { min: string; max: string; imp: string; exp: string }

const toRows = (z: Zone): Row[] => {
  const keys = new Map<string, Row>()
  for (const s of z.import_slabs) keys.set(`${s.min_weight}-${s.max_weight}`, { min: String(s.min_weight), max: String(s.max_weight), imp: String(s.price), exp: '' })
  for (const s of z.export_slabs) {
    const k = `${s.min_weight}-${s.max_weight}`
    const r = keys.get(k) ?? { min: String(s.min_weight), max: String(s.max_weight), imp: '', exp: '' }
    r.exp = String(s.price)
    keys.set(k, r)
  }
  return [...keys.values()].sort((a, b) => Number(a.min) - Number(b.min))
}
const toSlabs = (rows: Row[], key: 'imp' | 'exp'): Slab[] =>
  rows.filter((r) => r[key] !== '' && r.min !== '' && r.max !== '').map((r) => ({ min_weight: Number(r.min), max_weight: Number(r.max), price: Number(r[key]) }))
const zoneLabel = (z: Zone) => {
  const names = z.destinations.map(countryName)
  return names.length ? (names.length > 4 ? `${names.slice(0, 3).join(', ')} and ${names.length - 3} more` : names.join(', ')) : 'No countries yet'
}

/** CSV with a header: min,max,import,export (export optional). */
const parseCsv = (text: string): Row[] => {
  const lines = text.trim().split(/\r?\n/).filter(Boolean)
  const start = /[a-z]/i.test(lines[0] ?? '') ? 1 : 0
  return lines.slice(start).map((l) => {
    const [min, max, imp, exp] = l.split(/[,;\t]/).map((c) => c.trim().replace(/[₦,\s]/g, ''))
    return { min: min ?? '', max: max ?? '', imp: imp ?? '', exp: exp ?? '' }
  }).filter((r) => Number.isFinite(Number(r.min)) && Number.isFinite(Number(r.max)) && r.min !== '' && r.max !== '')
}

/** The input style without full width, for inputs that sit in a row. */
const FIELD = AINPUT.replace('w-full ', '')

export default function ZonesPage() {
  const qc = useQueryClient()
  const zones = useQuery({ queryKey: ['admin', 'pricing', 'zones'], queryFn: pricingAdmin.zones })
  const rate = useQuery({ queryKey: ['admin', 'pricing', 'rate'], queryFn: pricingAdmin.rate })
  const [code, setCode] = useState<number | null>(null)
  const [adding, setAdding] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const list = zones.data ?? []
  const zone = list.find((z) => z.code === code) ?? list[0]
  const fileRef = useRef<HTMLInputElement>(null)
  const [csvRows, setCsvRows] = useState<Row[] | null>(null)

  return (
    <div className="p-4 lg:p-6">
      <div className="flex items-start gap-3">
        <Link href="/admin/settings/pricing" aria-label="Back to pricing overview" className="mt-1 flex h-10 w-10 flex-none items-center justify-center rounded-[10px] border border-[#D5D9E2] bg-white hover:bg-[#F7F8FB]"><ArrowLeft className="h-4 w-4" /></Link>
        <div className="flex-1">
          <AdminTitle
            title="International zones"
            subtitle="Weight slabs for import and export, in naira"
            actions={
              <>
                <button type="button" className={ABTN_OUTLINE} disabled={!zone} onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" /> Upload slabs (CSV)</button>
                <button type="button" className={ABTN} onClick={() => setAdding(true)}><Plus className="h-4 w-4" /> Add zone</button>
              </>
            }
          />
        </div>
      </div>
      <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" className="sr-only" onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = ''
        if (!f) return
        const rows = parseCsv(await f.text())
        if (!rows.length) { setNotice({ kind: 'error', text: 'No rows found. The CSV needs columns: min, max, import, export.' }); return }
        setCsvRows(rows); setNotice({ kind: 'ok', text: `${rows.length} weight rows loaded into zone ${zone?.code}. Check them, then Save changes.` })
      }} />
      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}

      {zones.isLoading ? <Loader2 className="h-5 w-5 animate-spin text-[#5B6675]" /> : zones.isError ? <Notice kind="error">{errText(zones.error)}</Notice> : (
        <div className="grid items-start gap-5 lg:grid-cols-[290px_1fr]">
          <aside className={`${ACARD} p-2.5`}>
            {!list.length && <p className="p-3 text-sm text-[#5B6675]">No zones yet. Add one, or import the default config from Pricing overview.</p>}
            {list.map((z) => {
              const on = zone?.code === z.code
              return (
                <button key={z.code} type="button" onClick={() => { setCode(z.code); setCsvRows(null) }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left ${on ? 'border-2 border-[#3D47F2] bg-[#F3F4FF]' : 'border-2 border-transparent hover:bg-[#F7F8FB]'}`}>
                  <span className={`flex h-8 w-8 flex-none items-center justify-center rounded-full text-sm font-semibold ${on ? 'bg-[#E3E5FF] text-[#3D47F2]' : 'bg-[#F1F3F7] text-[#475467]'}`}>{z.code}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-[#14202E]">Zone {z.code}</span>
                    <span className="block truncate text-[13px] text-[#5B6675]">{zoneLabel(z)}</span>
                  </span>
                  <span className="text-xs text-[#5B6675]">{z.destinations.length}</span>
                </button>
              )
            })}
          </aside>
          {zone && <ZoneEditor key={zone.code + (csvRows ? '-csv' : '')} zone={zone} csvRows={csvRows} usdRate={rate.data?.ngn_per_usd} onNotice={setNotice} onSaved={() => { setCsvRows(null); qc.invalidateQueries({ queryKey: ['admin', 'pricing'] }) }} />}
        </div>
      )}

      {adding && <AddZone zones={list} onClose={() => setAdding(false)} onSaved={(c) => { setAdding(false); setCode(c); qc.invalidateQueries({ queryKey: ['admin', 'pricing'] }); setNotice({ kind: 'ok', text: `Zone ${c} added.` }) }} />}
    </div>
  )
}

function ZoneEditor({ zone, csvRows, usdRate, onNotice, onSaved }: { zone: Zone; csvRows: Row[] | null; usdRate?: number; onNotice: (n: { kind: 'ok' | 'error'; text: string }) => void; onSaved: () => void }) {
  const free = useQuery({ queryKey: ['admin', 'pricing', 'free-countries'], queryFn: pricingAdmin.freeCountries })
  const [base, setBase] = useState(zone.base_country || 'NG')
  const [dest, setDest] = useState(zone.destinations)
  const [rows, setRows] = useState<Row[]>(csvRows ?? toRows(zone))
  const [picking, setPicking] = useState(false)
  const [showAll, setShowAll] = useState(false)
  useEffect(() => { if (csvRows) setRows(csvRows) }, [csvRows])

  const dirty = base !== (zone.base_country || 'NG') || dest.join() !== zone.destinations.join() || JSON.stringify(rows) !== JSON.stringify(toRows(zone))
  const save = useMutation({
    mutationFn: () => pricingAdmin.patchZone(zone.code, { base_country_code: base, destination_country_codes: dest, import_slabs: toSlabs(rows, 'imp'), export_slabs: toSlabs(rows, 'exp') }),
    onSuccess: () => { onNotice({ kind: 'ok', text: `Zone ${zone.code} saved.` }); onSaved() },
    onError: (e) => onNotice({ kind: 'error', text: errText(e) }),
  })
  const remove = useMutation({
    mutationFn: () => pricingAdmin.deleteZone(zone.code),
    onSuccess: () => { onNotice({ kind: 'ok', text: `Zone ${zone.code} deleted.` }); onSaved() },
    onError: (e) => onNotice({ kind: 'error', text: errText(e) }),
  })
  const shown = showAll ? rows : rows.slice(0, 12)
  const maxKg = rows.length ? Math.max(...rows.map((r) => Number(r.max) || 0)) : 0
  const setRow = (i: number, k: keyof Row, v: string) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v.replace(/[^0-9.]/g, '') } : r)))
  const countries = useMemo(() => {
    const extra = (free.data ?? []).filter((c) => !dest.includes(c.code))
    return extra.sort((a, b) => countryName(a.code).localeCompare(countryName(b.code)))
  }, [free.data, dest])

  return (
    <div className="space-y-5">
      <section className={`${ACARD} overflow-hidden`}>
        <div className="flex items-center justify-between gap-3 border-b border-[#E6E8EE] px-5 py-4">
          <h2 className="text-[17px] font-semibold text-[#14202E]">Zone {zone.code}</h2>
          <div className="flex gap-2">
            <button type="button" className={ABTN_OUTLINE} disabled={remove.isPending} onClick={() => { if (window.confirm(`Delete zone ${zone.code}? Its weight slabs and zone surcharges are removed too, and its countries can't be priced until you add them to another zone.`)) remove.mutate() }}><Trash2 className="h-4 w-4" /> Delete</button>
            <button type="button" className={ABTN} disabled={!dirty || save.isPending} onClick={() => save.mutate()}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save changes</button>
          </div>
        </div>
        <div className="grid gap-5 p-5 md:grid-cols-[260px_1fr]">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#14202E]">Base country</span>
            <select value={base} onChange={(e) => setBase(e.target.value)} className={AINPUT}>
              {[...new Set([base, 'NG'])].map((c) => <option key={c} value={c}>{countryName(c)}</option>)}
            </select>
          </label>
          <div>
            <span className="mb-1.5 block text-sm font-semibold text-[#14202E]">Destination countries</span>
            <div className="flex flex-wrap gap-2">
              {dest.map((c) => (
                <span key={c} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#F1F3F7] pl-3 pr-2 text-sm text-[#14202E]">
                  {countryName(c)}
                  <button type="button" aria-label={`Remove ${countryName(c)}`} onClick={() => setDest((d) => d.filter((x) => x !== c))} className="rounded-full p-0.5 text-[#5B6675] hover:bg-[#E2E5EC]"><X className="h-3.5 w-3.5" /></button>
                </span>
              ))}
              {picking ? (
                <select autoFocus aria-label="Add a country" className={`${FIELD} h-8 w-56`} defaultValue="" onChange={(e) => { if (e.target.value) setDest((d) => [...d, e.target.value]); setPicking(false) }} onBlur={() => setPicking(false)}>
                  <option value="">Choose a country…</option>
                  {countries.map((c) => <option key={c.code} value={c.code}>{countryName(c.code)}</option>)}
                </select>
              ) : (
                <button type="button" onClick={() => setPicking(true)} className="inline-flex h-8 items-center gap-1.5 rounded-[10px] border border-[#D5D9E2] bg-white px-3 text-sm font-semibold text-[#14202E] hover:bg-[#F7F8FB]"><Plus className="h-4 w-4" /> Add country</button>
              )}
            </div>
            <p className="mt-2 text-xs text-[#5B6675]">Countries already in another zone aren&apos;t listed. Remove them there first.</p>
          </div>
        </div>
      </section>

      <section className={`${ACARD} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4">
          <h2 className="text-[17px] font-semibold text-[#14202E]">Weight slabs</h2>
          <span className="text-xs text-[#5B6675]">Showing {shown.length} of {rows.length} slabs{maxKg ? ` · up to ${maxKg} kg` : ''}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-sm">
            <thead>
              <tr className="border-y border-[#E6E8EE] text-left">
                <th className="px-4 py-3">Weight</th>
                <th className="px-4 py-3 text-right">Import (₦)</th>
                <th className="px-4 py-3 text-right">Export (₦)</th>
                <th className="px-4 py-3 text-right">Import in $</th>
                <th className="w-12 px-2 py-3"><span className="sr-only">Remove</span></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r, i) => (
                <tr key={i} className="border-b border-[#EEF0F5] last:border-0">
                  <td className="px-4 py-2.5">
                    <span className="flex items-center gap-1.5 font-semibold text-[#14202E]">
                      <input aria-label="From kg" value={r.min} onChange={(e) => setRow(i, 'min', e.target.value)} className="w-14 rounded-[8px] border border-transparent px-1.5 py-1 text-right hover:border-[#D5D9E2] focus:border-[#3D47F2] focus:outline-none" />–
                      <input aria-label="To kg" value={r.max} onChange={(e) => setRow(i, 'max', e.target.value)} className="w-14 rounded-[8px] border border-transparent px-1.5 py-1 hover:border-[#D5D9E2] focus:border-[#3D47F2] focus:outline-none" />kg
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right"><input aria-label={`Import price ${r.min} to ${r.max} kg`} inputMode="decimal" value={r.imp ? Number(r.imp).toLocaleString('en-NG') : ''} onChange={(e) => setRow(i, 'imp', e.target.value)} className="h-10 w-36 rounded-[10px] border border-[#D5D9E2] px-3 text-right outline-none focus:border-[#3D47F2]" /></td>
                  <td className="px-4 py-2.5 text-right"><input aria-label={`Export price ${r.min} to ${r.max} kg`} inputMode="decimal" value={r.exp ? Number(r.exp).toLocaleString('en-NG') : ''} onChange={(e) => setRow(i, 'exp', e.target.value)} className="h-10 w-36 rounded-[10px] border border-[#D5D9E2] px-3 text-right outline-none focus:border-[#3D47F2]" /></td>
                  <td className="px-4 py-2.5 text-right text-[#98A2B3]">{usdRate && r.imp ? `$${Math.round(Number(r.imp) / usdRate).toLocaleString()}` : '—'}</td>
                  <td className="px-2 py-2.5 text-right"><button type="button" aria-label="Remove row" onClick={() => setRows((rs) => rs.filter((_, j) => j !== (showAll ? i : i)))} className="rounded-lg p-1.5 text-[#98A2B3] hover:bg-[#FDECEA] hover:text-[#B42318]"><Trash2 className="h-4 w-4" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E8EE] px-5 py-3">
          <button type="button" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3D47F2]" onClick={() => { const last = rows[rows.length - 1]; const step = last ? Number(last.max) - Number(last.min) || 0.5 : 0.5; setRows([...rows, { min: last ? last.max : '0', max: last ? String(Number(last.max) + step) : '0.5', imp: '', exp: '' }]); setShowAll(true) }}><Plus className="h-4 w-4" /> Add row</button>
          {rows.length > 12 && <button type="button" className="text-sm text-[#475467] hover:underline" onClick={() => setShowAll((x) => !x)}>{showAll ? 'Show fewer' : `Show all ${rows.length}`}</button>}
        </div>
      </section>
    </div>
  )
}

function AddZone({ zones, onClose, onSaved }: { zones: Zone[]; onClose: () => void; onSaved: (code: number) => void }) {
  const free = useQuery({ queryKey: ['admin', 'pricing', 'free-countries'], queryFn: pricingAdmin.freeCountries })
  const next = zones.length ? Math.max(...zones.map((z) => z.code)) + 1 : 1
  const [code, setCode] = useState(String(next))
  const [dest, setDest] = useState<string[]>([])
  const [copyFrom, setCopyFrom] = useState(zones.length ? String(zones[zones.length - 1].code) : '')
  const save = useMutation({
    mutationFn: () => {
      const src = zones.find((z) => String(z.code) === copyFrom)
      return pricingAdmin.createZone({ zone_code: Number(code), base_country_code: 'NG', destination_country_codes: dest, import_slabs: src?.import_slabs ?? [], export_slabs: src?.export_slabs ?? [] })
    },
    onSuccess: () => onSaved(Number(code)),
  })
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14202E]/40 p-4" role="dialog" aria-modal="true" aria-labelledby="zone-title">
      <form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <h2 id="zone-title" className="text-lg font-semibold text-[#14202E]">Add a zone</h2>
        {save.isError && <div className="mt-3"><Notice kind="error">{errText(save.error)}</Notice></div>}
        <div className="mt-4 space-y-3">
          <label className="block"><span className="mb-1 block text-sm font-medium">Zone number</span><input inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} className={AINPUT} /></label>
          <label className="block"><span className="mb-1 block text-sm font-medium">Countries</span>
            <select className={AINPUT} value="" onChange={(e) => e.target.value && setDest((d) => [...d, e.target.value])}>
              <option value="">Add a country…</option>
              {(free.data ?? []).filter((c) => !dest.includes(c.code)).sort((a, b) => countryName(a.code).localeCompare(countryName(b.code))).map((c) => <option key={c.code} value={c.code}>{countryName(c.code)}</option>)}
            </select>
          </label>
          <div className="flex flex-wrap gap-2">{dest.map((c) => <span key={c} className="inline-flex h-7 items-center gap-1 rounded-full bg-[#F1F3F7] pl-3 pr-1.5 text-sm">{countryName(c)}<button type="button" aria-label={`Remove ${countryName(c)}`} onClick={() => setDest((d) => d.filter((x) => x !== c))}><X className="h-3.5 w-3.5" /></button></span>)}</div>
          <label className="block"><span className="mb-1 block text-sm font-medium">Start with the weight slabs of</span>
            <select value={copyFrom} onChange={(e) => setCopyFrom(e.target.value)} className={AINPUT}>
              <option value="">No slabs (add them after)</option>
              {zones.map((z) => <option key={z.code} value={z.code}>Zone {z.code}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={ABTN_OUTLINE}>Cancel</button>
          <button type="submit" disabled={save.isPending || !dest.length || !code} className={ABTN}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Add zone</button>
        </div>
      </form>
    </div>
  )
}
