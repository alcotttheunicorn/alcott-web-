'use client'

import { useState, type ComponentType } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Activity, BarChart3, Box, Car, Cpu, FileText, Fuel, LayoutGrid, Leaf, Loader2, MessageSquare, Pencil, Plus, Shirt,
  ShoppingBasket, Sparkles, Stethoscope, Tag, User, Wrench, X,
} from 'lucide-react'
import { ACARD, ABTN, ABTN_OUTLINE, AINPUT, AdminTitle, Notice } from '@/components/admin/ui'
import { errText, naira, pricingAdmin, type Category } from '@/lib/api/pricing-admin-api'

/** Same rule the server uses to make codes. */
const codeFor = (name: string) => name.trim().toUpperCase().replace(/&/g, 'AND').replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '')

const ICONS: [RegExp, ComponentType<{ className?: string }>, string][] = [
  [/DOCUMENT/, FileText, 'bg-[#EEF0FF] text-[#3D47F2]'],
  [/PERSONAL/, User, 'bg-[#E6F4EC] text-[#1E7A43]'],
  [/ELECTRON|GADGET|PHONE|COMPUTER/, Cpu, 'bg-[#FDECEA] text-[#B42318]'],
  [/FASHION|APPAREL|CLOTH/, Shirt, 'bg-[#FFF1E6] text-[#B4470C]'],
  [/BEAUTY|COSMETIC/, Sparkles, 'bg-[#F1F3F7] text-[#475467]'],
  [/FOOD|CONSUMABLE/, ShoppingBasket, 'bg-[#EEF0FF] text-[#3D47F2]'],
  [/MEDICAL|HEALTH|PHARM/, Stethoscope, 'bg-[#E6F4EC] text-[#1E7A43]'],
  [/INDUSTR|ENGINEER/, Activity, 'bg-[#FDECEA] text-[#B42318]'],
  [/AUTO|VEHICLE|CAR/, Car, 'bg-[#FFF1E6] text-[#B4470C]'],
  [/OIL|GAS/, Fuel, 'bg-[#F1F3F7] text-[#475467]'],
  [/COMMERCIAL|GOODS/, Box, 'bg-[#EEF0FF] text-[#3D47F2]'],
  [/SAMPLE/, LayoutGrid, 'bg-[#E6F4EC] text-[#1E7A43]'],
  [/MACHINE|OVERSIZ/, BarChart3, 'bg-[#FFF1E6] text-[#B4470C]'],
  [/HERB|PLANT/, Leaf, 'bg-[#E6F4EC] text-[#1E7A43]'],
  [/TOOL|PART/, Wrench, 'bg-[#F1F3F7] text-[#475467]'],
  [/OTHER/, MessageSquare, 'bg-[#FDECEA] text-[#B42318]'],
]
const iconFor = (code: string) => ICONS.find(([re]) => re.test(code)) ?? [/./, Tag, 'bg-[#F1F3F7] text-[#475467]'] as const

export default function CategoriesPage() {
  const qc = useQueryClient()
  const cats = useQuery({ queryKey: ['admin', 'pricing', 'categories'], queryFn: pricingAdmin.categories })
  const [name, setName] = useState('')
  const [cost, setCost] = useState('')
  const [editing, setEditing] = useState<Category | null>(null)
  const [showArchived, setShowArchived] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const refresh = () => { qc.invalidateQueries({ queryKey: ['admin', 'pricing'] }); qc.invalidateQueries({ queryKey: ['shipments'] }) }

  const add = useMutation({
    mutationFn: async () => {
      const c = await pricingAdmin.createCategory({ name: name.trim() })
      if (cost !== '' && Number(cost) > 0) await pricingAdmin.addSurcharge({ category: c.code, cost_per_kg: Number(cost) })
      return c
    },
    onSuccess: (c) => { setNotice({ kind: 'ok', text: `${c.name} added. Customers can pick it when they book.` }); setName(''); setCost(''); refresh() },
    onError: (e) => setNotice({ kind: 'error', text: errText(e) }),
  })
  const all = cats.data ?? []
  const list = all.filter((c) => c.is_active || showArchived)
  const archived = all.filter((c) => !c.is_active).length

  return (
    <div className="p-4 lg:p-6">
      <AdminTitle title="Package categories" subtitle="Shown to customers when they book. Codes are made from the name and cannot be changed." actions={<button type="button" className={ABTN} onClick={() => document.getElementById('cat-name')?.focus()}><Plus className="h-4 w-4" /> Add category</button>} />
      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}

      <form className={`${ACARD} grid items-end gap-3 p-5 md:grid-cols-[1.3fr_1.3fr_180px_auto]`} onSubmit={(e) => { e.preventDefault(); if (name.trim()) add.mutate() }}>
        <label><span className="mb-1.5 block text-sm font-semibold text-[#14202E]">Name</span><input id="cat-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Musical instruments" className={AINPUT} /></label>
        <label><span className="mb-1.5 block text-sm font-semibold text-[#14202E]">Code (automatic)</span><input readOnly tabIndex={-1} aria-label="Code" value={codeFor(name)} placeholder="MUSICAL_INSTRUMENTS" className={`${AINPUT} !bg-[#F1F3F7] font-mono !text-[#5B6675]`} /></label>
        <label><span className="mb-1.5 block text-sm font-semibold text-[#14202E]">Surcharge (optional)</span><input inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="₦ per kg" className={AINPUT} /></label>
        <button type="submit" className={ABTN} disabled={!name.trim() || add.isPending}>{add.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Add</button>
      </form>

      {cats.isLoading ? <Loader2 className="mt-5 h-5 w-5 animate-spin text-[#5B6675]" /> : cats.isError ? <div className="mt-5"><Notice kind="error">{errText(cats.error)}</Notice></div> : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((c) => {
            const [, Icon, tone] = iconFor(c.code)
            const n = c._count?.shipments ?? 0
            return (
              <section key={c.id} className={`${ACARD} flex flex-col p-4 ${c.is_active ? '' : 'opacity-60'}`}>
                <div className="flex items-start justify-between">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}><Icon className="h-5 w-5" /></span>
                  <button type="button" aria-label={`Edit ${c.name}`} onClick={() => setEditing(c)} className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#D5D9E2] text-[#475467] hover:bg-[#F7F8FB]"><Pencil className="h-3.5 w-3.5" /></button>
                </div>
                <h2 className="mt-3 text-[17px] font-semibold text-[#14202E]">{c.name}</h2>
                <p className="mt-1 truncate font-mono text-[11px] text-[#5B6675]">{c.code}</p>
                <div className="mt-auto flex items-center justify-between border-t border-[#EEF0F5] pt-3 text-sm">
                  <span className="text-[#5B6675]">{n} shipment{n === 1 ? '' : 's'}{c.is_active ? '' : ' · archived'}</span>
                  {c.surcharge ? <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1E6] px-2.5 py-1 text-xs font-semibold text-[#B4470C]"><span className="h-1.5 w-1.5 rounded-full bg-current" />+{naira(c.surcharge.cost_per_kg)}/kg</span> : <span className="text-[#5B6675]">No surcharge</span>}
                </div>
              </section>
            )
          })}
        </div>
      )}
      {archived > 0 && <button type="button" onClick={() => setShowArchived((x) => !x)} className="mt-4 text-sm font-semibold text-[#3D47F2]">{showArchived ? 'Hide archived' : `Show ${archived} archived`}</button>}

      {editing && <EditCategory c={editing} onClose={() => setEditing(null)} onDone={(t, kind = 'ok') => { setEditing(null); setNotice({ kind, text: t }); refresh() }} />}
    </div>
  )
}

function EditCategory({ c, onClose, onDone }: { c: Category; onClose: () => void; onDone: (text: string, kind?: 'ok' | 'error') => void }) {
  const [name, setName] = useState(c.name)
  const [description, setDescription] = useState(c.description ?? '')
  const [cost, setCost] = useState(c.surcharge ? String(c.surcharge.cost_per_kg) : '')
  const [active, setActive] = useState(c.is_active)
  const n = c._count?.shipments ?? 0
  const save = useMutation({
    mutationFn: async () => {
      await pricingAdmin.updateCategory(c.id, { name: name.trim(), description: description.trim(), is_active: active })
      const v = cost === '' ? 0 : Number(cost)
      if (c.surcharge && !v) await pricingAdmin.removeSurcharge(c.surcharge.id)
      else if (c.surcharge && v !== c.surcharge.cost_per_kg) await pricingAdmin.setSurcharge(c.surcharge.id, v)
      else if (!c.surcharge && v) await pricingAdmin.addSurcharge({ category: c.code, cost_per_kg: v })
    },
    onSuccess: () => onDone(`${name.trim()} saved.`),
  })
  const remove = useMutation({
    mutationFn: () => pricingAdmin.deleteCategory(c.id),
    onSuccess: () => onDone(n ? `${c.name} is on ${n} shipment${n === 1 ? '' : 's'}, so it was archived. Customers can't pick it any more.` : `${c.name} deleted.`),
  })
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14202E]/40 p-4" role="dialog" aria-modal="true" aria-labelledby="cat-title">
      <form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 id="cat-title" className="text-lg font-semibold text-[#14202E]">Edit {c.name}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 hover:bg-[#F1F3F7]"><X className="h-5 w-5" /></button>
        </div>
        {(save.isError || remove.isError) && <div className="mt-3"><Notice kind="error">{errText(save.error || remove.error)}</Notice></div>}
        <div className="mt-4 space-y-3">
          <label className="block"><span className="mb-1 block text-sm font-medium">Name</span><input value={name} onChange={(e) => setName(e.target.value)} className={AINPUT} /><span className="mt-1 block font-mono text-xs text-[#5B6675]">Code stays {c.code}</span></label>
          <label className="block"><span className="mb-1 block text-sm font-medium">Description</span><input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Shown to customers under the name" className={AINPUT} /></label>
          <label className="block"><span className="mb-1 block text-sm font-medium">Surcharge (₦ per kg)</span><input inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="None" className={AINPUT} /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Customers can pick it when booking</label>
        </div>
        <div className="mt-5 flex items-center justify-between gap-2">
          <button type="button" className="text-sm font-semibold text-[#B42318] disabled:opacity-50" disabled={remove.isPending} onClick={() => { if (window.confirm(n ? `${c.name} is on ${n} shipment${n === 1 ? '' : 's'}. It will be archived, not deleted. Go ahead?` : `Delete ${c.name}?`)) remove.mutate() }}>{n ? 'Archive' : 'Delete'}</button>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className={ABTN_OUTLINE}>Cancel</button>
            <button type="submit" disabled={save.isPending || !name.trim()} className={ABTN}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save</button>
          </div>
        </div>
      </form>
    </div>
  )
}
