'use client'

import { useMemo, useState, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Check, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react'
import { ACARD, ABTN, AINPUT, AdminTitle, Notice } from '@/components/admin/ui'
import { errText, naira, pricingAdmin, shortK, type ZoneSurcharge } from '@/lib/api/pricing-admin-api'

const money = (v: string) => v.replace(/[^0-9.]/g, '')

/** The input style without full width, for inputs that sit in a row. */
const FIELD = AINPUT.replace('w-full ', '')

export default function SurchargesPage() {
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  return (
    <div className="p-4 lg:p-6">
      <AdminTitle title="Surcharges" subtitle="Extra per-kg fees added to quotes" />
      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}
      <div className="grid items-start gap-5 xl:grid-cols-[440px_1fr]">
        <CategorySurcharges onNotice={setNotice} />
        <ZoneGrid onNotice={setNotice} />
      </div>
    </div>
  )
}

type OnNotice = (n: { kind: 'ok' | 'error'; text: string }) => void

function CategorySurcharges({ onNotice }: { onNotice: OnNotice }) {
  const qc = useQueryClient()
  const cats = useQuery({ queryKey: ['admin', 'pricing', 'categories'], queryFn: pricingAdmin.categories })
  const rows = useQuery({ queryKey: ['admin', 'pricing', 'surcharges'], queryFn: pricingAdmin.surcharges })
  const [cat, setCat] = useState('')
  const [cost, setCost] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [editCost, setEditCost] = useState('')
  const nameOf = (code: string) => cats.data?.find((c) => c.code === code)?.name ?? code
  const used = new Set((rows.data ?? []).map((r) => r.category))
  const free = (cats.data ?? []).filter((c) => c.is_active && !used.has(c.code))
  const refresh = () => { qc.invalidateQueries({ queryKey: ['admin', 'pricing', 'surcharges'] }); qc.invalidateQueries({ queryKey: ['admin', 'pricing', 'categories'] }) }
  const fail = (e: unknown) => onNotice({ kind: 'error', text: errText(e) })

  const add = useMutation({ mutationFn: () => pricingAdmin.addSurcharge({ category: cat, cost_per_kg: Number(cost) }), onSuccess: () => { onNotice({ kind: 'ok', text: `${nameOf(cat)} now adds ${naira(Number(cost))} per kg.` }); setCat(''); setCost(''); refresh() }, onError: fail })
  const save = useMutation({ mutationFn: (id: string) => pricingAdmin.setSurcharge(id, Number(editCost)), onSuccess: () => { setEditing(null); refresh() }, onError: fail })
  const remove = useMutation({ mutationFn: (id: string) => pricingAdmin.removeSurcharge(id), onSuccess: refresh, onError: fail })
  const example = (rows.data ?? [])[0]

  return (
    <section className={`${ACARD} overflow-hidden`}>
      <div className="flex items-center justify-between border-b border-[#E6E8EE] px-5 py-4">
        <h2 className="text-[17px] font-semibold text-[#14202E]">Category surcharges</h2>
        <span className="text-xs text-[#5B6675]">One per category</span>
      </div>
      <form className="flex gap-2 border-b border-[#E6E8EE] p-5" onSubmit={(e) => { e.preventDefault(); if (cat && Number(cost) >= 0 && cost !== '') add.mutate() }}>
        <select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)} className={`${FIELD} min-w-0 flex-1`}>
          <option value="">Select category…</option>
          {free.map((c) => <option key={c.id} value={c.code}>{c.name}</option>)}
        </select>
        <input aria-label="Naira per kg" inputMode="decimal" value={cost} onChange={(e) => setCost(money(e.target.value))} placeholder="₦ per kg" className={`${FIELD} w-[110px] flex-none`} />
        <button type="submit" className={ABTN} disabled={!cat || cost === '' || add.isPending}>{add.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add</button>
      </form>
      <ul>
        {rows.isLoading && <li className="p-5 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-[#5B6675]" /></li>}
        {!rows.isLoading && !(rows.data ?? []).length && <li className="p-5 text-sm text-[#5B6675]">No category surcharges. Add one for goods that cost more to handle.</li>}
        {(rows.data ?? []).map((r) => (
          <li key={r.id} className="flex items-center gap-3 border-b border-[#EEF0F5] px-5 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-[#14202E]">{nameOf(r.category)}</p>
              <p className="truncate font-mono text-[11px] text-[#5B6675]">{r.category}</p>
            </div>
            {editing === r.id ? (
              <form className="flex items-center gap-1.5" onSubmit={(e) => { e.preventDefault(); save.mutate(r.id) }}>
                <input autoFocus aria-label="Naira per kg" inputMode="decimal" value={editCost} onChange={(e) => setEditCost(money(e.target.value))} className="h-9 w-24 rounded-[8px] border border-[#D5D9E2] px-2 text-right text-sm outline-none focus:border-[#3D47F2]" />
                <IconBtn label="Save" onClick={() => save.mutate(r.id)}><Check className="h-4 w-4 text-[#1E7A43]" /></IconBtn>
                <IconBtn label="Cancel" onClick={() => setEditing(null)}><X className="h-4 w-4" /></IconBtn>
              </form>
            ) : (
              <>
                <p className="text-[17px] font-bold text-[#14202E]">{naira(r.cost_per_kg)}/kg</p>
                <IconBtn label={`Change ${nameOf(r.category)}`} onClick={() => { setEditing(r.id); setEditCost(String(r.cost_per_kg)) }}><Pencil className="h-3.5 w-3.5" /></IconBtn>
                <IconBtn label={`Remove ${nameOf(r.category)}`} danger onClick={() => { if (window.confirm(`Remove the surcharge on ${nameOf(r.category)}?`)) remove.mutate(r.id) }}><Trash2 className="h-3.5 w-3.5" /></IconBtn>
              </>
            )}
          </li>
        ))}
      </ul>
      {example && <p className="px-5 py-4 text-sm text-[#5B6675]">Example: 3 kg of {nameOf(example.category).toLowerCase()} adds {naira(3 * example.cost_per_kg)} to the shipping quote.</p>}
    </section>
  )
}

function IconBtn({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className={`flex h-9 w-9 flex-none items-center justify-center rounded-[10px] border ${danger ? 'border-[#F3C6C2] text-[#B42318] hover:bg-[#FDECEA]' : 'border-[#D5D9E2] text-[#475467] hover:bg-[#F7F8FB]'}`}>{children}</button>
  )
}

/** Blue scale from light (cheapest) to full brand blue (dearest). */
const cellStyle = (v: number, min: number, max: number) => {
  const t = max > min ? (v - min) / (max - min) : 0.5
  const from = [233, 235, 254]
  const to = [61, 71, 242]
  const c = from.map((f, i) => Math.round(f + (to[i] - f) * (0.15 + 0.85 * t)))
  return { background: `rgb(${c.join(',')})`, color: t > 0.35 ? '#fff' : '#14202E' }
}

function ZoneGrid({ onNotice }: { onNotice: OnNotice }) {
  const qc = useQueryClient()
  const zones = useQuery({ queryKey: ['admin', 'pricing', 'zones'], queryFn: pricingAdmin.zones })
  const rows = useQuery({ queryKey: ['admin', 'pricing', 'zone-surcharges'], queryFn: pricingAdmin.zoneSurcharges })
  const codes = useMemo(() => {
    const c = (zones.data ?? []).map((z) => z.code)
    return c.length ? c : [1, 2, 3, 4, 5, 6, 7, 8]
  }, [zones.data])
  const byKey = useMemo(() => Object.fromEntries((rows.data ?? []).map((r) => [`${r.from_zone}-${r.to_zone}`, r])) as Record<string, ZoneSurcharge>, [rows.data])
  const values = (rows.data ?? []).map((r) => r.cost_per_kg)
  const min = values.length ? Math.min(...values) : 0
  const max = values.length ? Math.max(...values) : 0
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [cost, setCost] = useState('')
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'pricing', 'zone-surcharges'] })

  const set = useMutation({
    mutationFn: async () => {
      const f = Number(from), t = Number(to), c = cost === '' ? null : Number(cost)
      const existing = byKey[`${f}-${t}`]
      if (c === null || c === 0) { if (existing) await pricingAdmin.removeZoneSurcharge(existing.id); return 'removed' }
      if (existing) await pricingAdmin.setZoneSurcharge(existing.id, c)
      else await pricingAdmin.addZoneSurcharge({ from_zone: f, to_zone: t, cost_per_kg: c })
      return 'set'
    },
    onSuccess: (what) => { onNotice({ kind: 'ok', text: what === 'removed' ? `Zone ${from} to zone ${to} no longer has a surcharge.` : `Zone ${from} to zone ${to} is now ${naira(Number(cost))} per kg.` }); refresh() },
    onError: (e) => onNotice({ kind: 'error', text: errText(e) }),
  })
  const pick = (f: number, t: number) => {
    if (f === t) return
    setFrom(String(f)); setTo(String(t)); setCost(byKey[`${f}-${t}`] ? String(byKey[`${f}-${t}`].cost_per_kg) : '')
  }

  return (
    <section className={`${ACARD} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E8EE] px-5 py-4">
        <h2 className="text-[17px] font-semibold text-[#14202E]">Zone surcharges</h2>
        <span className="text-xs text-[#5B6675]">₦ per kg, from row zone to column zone · same zone is never charged</span>
      </div>
      <form className="flex flex-wrap items-center gap-2 border-b border-[#E6E8EE] p-5" onSubmit={(e) => { e.preventDefault(); if (from && to && from !== to) set.mutate(); else onNotice({ kind: 'error', text: 'Choose two different zones' }) }}>
        <select aria-label="From zone" value={from} onChange={(e) => { const v = e.target.value; setFrom(v); const t = v === to ? '' : to; setTo(t); const k = byKey[`${v}-${t}`]; setCost(k ? String(k.cost_per_kg) : '') }} className={`${FIELD} min-w-[140px] flex-1`}>
          <option value="">From zone…</option>
          {codes.map((c) => <option key={c} value={c}>Zone {c}</option>)}
        </select>
        <ArrowRight className="h-4 w-4 flex-none text-[#98A2B3]" />
        <select aria-label="To zone" value={to} onChange={(e) => { setTo(e.target.value); const k = byKey[`${from}-${e.target.value}`]; setCost(k ? String(k.cost_per_kg) : '') }} className={`${FIELD} min-w-[140px] flex-1`}>
          <option value="">To zone…</option>
          {codes.filter((c) => String(c) !== from).map((c) => <option key={c} value={c}>Zone {c}</option>)}
        </select>
        <input aria-label="Naira per kg" inputMode="decimal" value={cost} onChange={(e) => setCost(money(e.target.value))} placeholder="₦ per kg" className={`${FIELD} w-[120px] flex-none`} />
        <button type="submit" className={ABTN} disabled={set.isPending || !from || !to}>{set.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Set'}</button>
      </form>
      <div className="overflow-x-auto p-5">
        <table className="w-full min-w-[560px] border-separate border-spacing-1.5 text-sm">
          <thead>
            <tr>
              <th className="pr-3 text-left text-[11px] font-semibold uppercase tracking-wide text-[#5B6675]">From ↓ to →</th>
              {codes.map((c) => <th key={c} className="text-center text-[15px] font-bold text-[#14202E]">Z{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {codes.map((f) => (
              <tr key={f}>
                <th className="pr-3 text-left text-[13px] font-semibold text-[#475467]">Zone {f}</th>
                {codes.map((t) => {
                  const r = byKey[`${f}-${t}`]
                  const active = String(f) === from && String(t) === to
                  if (f === t) return <td key={t} className="h-10 rounded-lg bg-[repeating-linear-gradient(135deg,#F1F3F7_0,#F1F3F7_6px,#fff_6px,#fff_12px)] text-center text-[#C4C9D4]">—</td>
                  return (
                    <td key={t} className="p-0">
                      <button type="button" onClick={() => pick(f, t)} aria-label={`Zone ${f} to zone ${t}: ${r ? `${naira(r.cost_per_kg)} per kg` : 'no surcharge'}`}
                        className={`h-10 w-full rounded-lg text-[13px] font-semibold transition ${active ? 'ring-2 ring-[#14202E] ring-offset-1' : ''} ${r ? '' : 'border border-dashed border-[#D5D9E2] text-[#98A2B3] hover:border-[#3D47F2]'}`}
                        style={r ? cellStyle(r.cost_per_kg, min, max) : undefined}>
                        {r ? shortK(r.cost_per_kg) : '+'}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B6675]">
          <span className="flex items-center gap-2">{values.length ? <>{naira(min)} <span className="h-2 w-48 rounded-full bg-gradient-to-r from-[#E9EBFE] to-[#3D47F2]" /> {naira(max)} per kg</> : 'No zone surcharges yet'}</span>
          <span>Click a cell to edit · leave the amount empty and Set to remove · {values.length} route{values.length === 1 ? '' : 's'}</span>
        </div>
      </div>
    </section>
  )
}
