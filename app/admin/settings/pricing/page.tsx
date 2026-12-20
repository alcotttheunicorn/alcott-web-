'use client'

import Link from 'next/link'
import { useEffect, useState, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, DollarSign, Globe2, Loader2, Map, Upload } from 'lucide-react'
import { ACARD, ABTN, AINPUT, AdminTitle, Chip, Notice } from '@/components/admin/ui'
import { errText, naira, pricingAdmin, type Premise } from '@/lib/api/pricing-admin-api'

const PREMISE_FIELDS: [keyof Premise, string][] = [
  ['base_range_cost', 'Base range cost'],
  ['cost_per_km', 'Cost per km'],
  ['cost_per_minute', 'Cost per minute'],
  ['cost_per_kg', 'Cost per kg'],
]
const when = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '')

export default function PricingOverviewPage() {
  const qc = useQueryClient()
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const overview = useQuery({ queryKey: ['admin', 'pricing', 'overview'], queryFn: pricingAdmin.overview })
  const rate = useQuery({ queryKey: ['admin', 'pricing', 'rate'], queryFn: pricingAdmin.rate })
  const premise = useQuery({ queryKey: ['admin', 'pricing', 'premise'], queryFn: pricingAdmin.premise })

  const [rateInput, setRateInput] = useState(() => (rate.data?.ngn_per_usd ? String(rate.data.ngn_per_usd) : ''))
  useEffect(() => { if (rate.data?.ngn_per_usd) setRateInput(String(rate.data.ngn_per_usd)) }, [rate.data?.ngn_per_usd])
  const saveRate = useMutation({
    mutationFn: () => pricingAdmin.setRate(Number(rateInput.replace(/[,\s₦]/g, ''))),
    onSuccess: (r) => { qc.setQueryData(['admin', 'pricing', 'rate'], r); qc.invalidateQueries({ queryKey: ['pricing'] }); setNotice({ kind: 'ok', text: `Exchange rate is now ₦${r.ngn_per_usd.toLocaleString()} per $1.` }) },
    onError: (e) => setNotice({ kind: 'error', text: errText(e) }),
  })

  const fromPremise = (d?: Premise | null): Record<keyof Premise, string> => ({ base_range_cost: String(d?.base_range_cost ?? ''), cost_per_km: String(d?.cost_per_km ?? ''), cost_per_minute: String(d?.cost_per_minute ?? ''), cost_per_kg: String(d?.cost_per_kg ?? '') })
  const [p, setP] = useState<Record<keyof Premise, string>>(() => fromPremise(premise.data))
  useEffect(() => {
    if (premise.data) setP(fromPremise(premise.data))
  }, [premise.data])
  const nums = Object.fromEntries(PREMISE_FIELDS.map(([k]) => [k, Number(p[k])])) as Premise
  const premiseReady = PREMISE_FIELDS.every(([k]) => p[k] !== '' && Number.isFinite(nums[k]) && nums[k] >= 0)
  const preview = premiseReady ? nums.base_range_cost + 14 * nums.cost_per_km + 35 * nums.cost_per_minute + 2 * nums.cost_per_kg : null
  const savePremise = useMutation({
    mutationFn: () => pricingAdmin.setPremise(nums),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'pricing', 'premise'] }); setNotice({ kind: 'ok', text: 'Local delivery rates saved.' }) },
    onError: (e) => setNotice({ kind: 'error', text: errText(e) }),
  })

  return (
    <div className="p-4 lg:p-6">
      <AdminTitle title="Pricing overview" subtitle="What customers are charged on the app and website" />
      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}

      <div className="grid gap-4 lg:grid-cols-3">
        <SummaryCard icon={<Globe2 className="h-5 w-5" />} tone="bg-[#EEF0FF] text-[#3D47F2]" label="International zones" value={overview.data?.zones} href="/admin/settings/pricing/zones" link="Manage zones and weight slabs" />
        <SummaryCard icon={<Map className="h-5 w-5" />} tone="bg-[#E6F4EC] text-[#1E7A43]" label="Domestic regions" value={overview.data?.regions} href="/admin/settings/pricing/regions" link="Manage regions and prices" />
        <section className={`${ACARD} p-5`}>
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FDECEA] text-[#B42318]"><DollarSign className="h-5 w-5" /></span>
          <p className="mt-4 text-[13px] text-[#5B6675]">Exchange rate</p>
          <p className="mt-1 text-[34px] font-bold leading-tight text-[#14202E]">{rate.data ? `₦${rate.data.ngn_per_usd.toLocaleString()}` : '—'} <span className="text-base font-medium text-[#5B6675]">per $1</span></p>
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = Number(rateInput.replace(/[,\s₦]/g, '')); if (!(v > 0)) { setNotice({ kind: 'error', text: 'Enter naira per dollar, e.g. 1400' }); return } saveRate.mutate() }}>
            <input aria-label="Naira per dollar" inputMode="decimal" value={rateInput} onChange={(e) => setRateInput(e.target.value)} className={AINPUT} />
            <button type="submit" className={ABTN} disabled={saveRate.isPending || rateInput === String(rate.data?.ngn_per_usd ?? '')}>{saveRate.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save'}</button>
          </form>
          {rate.data?.updated_at && <p className="mt-2 text-xs text-[#5B6675]">Last changed {when(rate.data.updated_at)}{rate.data.updated_by_name ? ` by ${rate.data.updated_by_name}` : ''}</p>}
        </section>
      </div>

      <section id="local" className={`${ACARD} mt-5 scroll-mt-24 overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E8EE] px-5 py-4">
          <h2 className="text-[17px] font-semibold text-[#14202E]">Local delivery rates (within a city)</h2>
          <span className="text-xs text-[#5B6675]">Used for same-city deliveries priced by distance and time</span>
        </div>
        <form className="p-5" onSubmit={(e) => { e.preventDefault(); if (!premiseReady) { setNotice({ kind: 'error', text: 'Fill all four rates with numbers' }); return } savePremise.mutate() }}>
          <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto]">
            {PREMISE_FIELDS.map(([k, label]) => (
              <label key={k} className="block">
                <span className="mb-1.5 block text-sm font-semibold text-[#14202E]">{label}</span>
                <span className="relative block">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#5B6675]">₦</span>
                  <input inputMode="decimal" value={p[k]} onChange={(e) => setP((x) => ({ ...x, [k]: e.target.value.replace(/[^0-9.]/g, '') }))} className={`${AINPUT} pl-7`} placeholder="0" />
                </span>
              </label>
            ))}
            <button type="submit" className={ABTN} disabled={savePremise.isPending}>{savePremise.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save rates</button>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F7F8FB] px-4 py-3 text-sm">
            <p><b className="text-[#14202E]">Preview</b> <span className="ml-3 text-[#5B6675]">Yaba → Ikeja · 14 km · 35 min · 2 kg</span></p>
            <p><b className="text-[#14202E]">{preview === null ? '₦ —' : naira(preview)}</b> <span className="ml-2 text-xs text-[#5B6675]">{preview === null ? 'fill the rates to see a price' : 'base + km + minutes + kg'}</span></p>
          </div>
        </form>
      </section>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
        <QuoteCalculator />
        <ImportDefaults onDone={(text, kind) => setNotice({ kind, text })} />
      </div>
    </div>
  )
}

function SummaryCard({ icon, tone, label, value, href, link }: { icon: ReactNode; tone: string; label: string; value?: number; href: string; link: string }) {
  return (
    <section className={`${ACARD} p-5`}>
      <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}>{icon}</span>
      <p className="mt-4 text-[13px] text-[#5B6675]">{label}</p>
      <p className="mt-1 text-[34px] font-bold leading-tight text-[#14202E]">{value ?? '—'}</p>
      <Link href={href} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-[#3D47F2] hover:underline">{link} <ArrowRight className="h-4 w-4" /></Link>
    </section>
  )
}

function QuoteCalculator() {
  const cats = useQuery({ queryKey: ['admin', 'pricing', 'categories'], queryFn: pricingAdmin.categories })
  const [f, setF] = useState({ from: 'Lagos, Nigeria', to: 'London, United Kingdom', weight: '2', category: '' })
  const q = useMutation({ mutationFn: () => pricingAdmin.quote({ sender_address: f.from, receiver_address: f.to, weight: Number(f.weight), category: f.category || undefined }) })
  const r = q.data
  const slab = r?.price?.slab ?? (r?.price?.min_weight !== undefined ? { min_weight: r.price.min_weight!, max_weight: r.price.max_weight! } : null)
  const kind = r?.pricing_type === 'INTERNATIONAL_ZONE' ? `Zone ${r.zone_code ?? r.to_zone ?? ''}` : r?.pricing_type === 'PREMISE' ? 'Within a city' : r?.pricing_type ? 'Domestic' : ''
  const extras = [r?.surcharge ? `category surcharge ${naira(r.surcharge.amount)}` : null, r?.zone_surcharge ? `zone surcharge ${naira(r.zone_surcharge.amount)}` : null].filter(Boolean)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))

  return (
    <section className={`${ACARD} overflow-hidden`}>
      <h2 className="flex items-center gap-2 border-b border-[#E6E8EE] px-5 py-4 text-[17px] font-semibold text-[#14202E]">Quote calculator <span className="rounded bg-[#E5322D] px-1.5 py-0.5 text-[10px] font-bold text-white">NEW</span></h2>
      <form className="p-5" onSubmit={(e) => { e.preventDefault(); q.mutate() }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label><span className="mb-1.5 block text-sm font-semibold text-[#14202E]">From</span><input value={f.from} onChange={set('from')} className={AINPUT} /></label>
          <label><span className="mb-1.5 block text-sm font-semibold text-[#14202E]">To</span><input value={f.to} onChange={set('to')} className={AINPUT} /></label>
          <label><span className="mb-1.5 block text-sm font-semibold text-[#14202E]">Weight (kg)</span><input inputMode="decimal" value={f.weight} onChange={set('weight')} className={AINPUT} /></label>
          <label><span className="mb-1.5 block text-sm font-semibold text-[#14202E]">Category</span>
            <select value={f.category} onChange={set('category')} className={AINPUT}>
              <option value="">Any</option>
              {(cats.data ?? []).filter((c) => c.is_active).map((c) => <option key={c.id} value={c.code}>{c.name}</option>)}
            </select>
          </label>
        </div>
        <button type="submit" className={`${ABTN} mt-4`} disabled={q.isPending}>{q.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Work out the price</button>
        {q.isError && <p className="mt-3 text-sm text-[#B42318]">{errText(q.error, 'No price for that route and weight.')}</p>}
        {r && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#EEF0FF] px-4 py-3.5">
            <div>
              <p className="text-[15px] text-[#14202E]">{kind}{slab ? ` · ${slab.min_weight}–${slab.max_weight} kg slab` : ''}</p>
              <p className="text-xs text-[#5B6675]">{extras.length ? `includes ${extras.join(' and ')}` : 'no surcharge for this category'}</p>
            </div>
            <p className="text-[26px] font-bold text-[#3D47F2]">{naira(r.price?.amount)}</p>
          </div>
        )}
      </form>
    </section>
  )
}

function ImportDefaults({ onDone }: { onDone: (text: string, kind: 'ok' | 'error') => void }) {
  const qc = useQueryClient()
  const [sure, setSure] = useState(false)
  const run = useMutation({
    mutationFn: pricingAdmin.importDefaults,
    onSuccess: (r) => { setSure(false); qc.invalidateQueries({ queryKey: ['admin', 'pricing'] }); onDone(r.message || 'Default pricing imported.', 'ok') },
    onError: (e) => onDone(errText(e), 'error'),
  })
  return (
    <section className="overflow-hidden rounded-2xl border border-[#F3C6C2] bg-white">
      <div className="flex items-center justify-between border-b border-[#E6E8EE] px-5 py-4">
        <h2 className="text-[17px] font-semibold text-[#14202E]">Re-import pricing config</h2>
        <Chip tone="r">Careful</Chip>
      </div>
      <div className="p-5 text-sm text-[#475467]">
        <p>Restores the default pricing from the back end. This can overwrite zones, regions and slabs you have changed here.</p>
        <label className="mt-4 flex items-center gap-2.5 text-[#14202E]"><input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} className="h-4 w-4" /> I understand this may overwrite current prices</label>
        <button type="button" disabled={!sure || run.isPending} onClick={() => run.mutate()} className="mt-4 inline-flex h-10 items-center gap-2 rounded-[10px] border border-[#E5A29C] bg-white px-4 text-sm font-semibold text-[#B42318] hover:bg-[#FDECEA] disabled:opacity-50">
          {run.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Import default config
        </button>
      </div>
    </section>
  )
}
