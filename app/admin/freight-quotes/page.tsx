'use client'

import Link from 'next/link'
import { useEffect, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Loader2, Mail, Plane, Plus, Search, Ship, X } from 'lucide-react'
import { ACARD, ABTN, ABTN_OUTLINE, AINPUT, AdminTitle, Chip, Notice, Segmented, Stat } from '@/components/admin/ui'
import { STAGE, initials, place, rfqApi, type RfqRow, type RfqStage } from '@/lib/api/rfq-api'
import { mailApi } from '@/lib/api/mail-api'
import { apiErrorMessage } from '@/lib/api/dashboard-api'

type StageTab = 'ALL' | RfqStage
type ModeTab = 'all' | 'AIR' | 'SEA'

const millions = (n: number) => (n >= 1e6 ? `₦${(n / 1e6).toFixed(1)}m` : `₦${Math.round(n).toLocaleString('en-NG')}`)
const duration = (mins: number | null) => (mins === null ? '—' : mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`)

export default function FreightRfqsPage() {
  const [stage, setStage] = useState<StageTab>('ALL')
  const [mode, setMode] = useState<ModeTab>('all')
  const [q, setQ] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState<'new' | 'email' | null>(null)
  useEffect(() => {
    const t = window.setTimeout(() => { setSearch(q.trim()); setPage(1) }, 300)
    return () => window.clearTimeout(t)
  }, [q])

  const stats = useQuery({ queryKey: ['admin', 'rfqs', 'stats'], queryFn: rfqApi.stats })
  const list = useQuery({ queryKey: ['admin', 'rfqs', stage, mode, search, page], queryFn: () => rfqApi.list({ stage: stage === 'ALL' ? undefined : stage, mode: mode === 'all' ? undefined : mode, q: search || undefined, page }) })
  const s = stats.data
  const rows = list.data?.rows ?? []
  const count = (k: RfqStage) => s?.stages?.[k] ?? 0
  const all = s ? Object.values(s.stages).reduce((a, b) => a + b, 0) : 0

  return (
    <div className="p-4 lg:p-6">
      <AdminTitle
        title="Freight RFQs"
        badge="NEW"
        subtitle="Air and sea freight requests from the website, app and email. Reply to customers and agents from here."
        actions={
          <>
            <button type="button" className={ABTN_OUTLINE} onClick={() => setDialog('email')}><Mail className="h-4 w-4" /> Import from email</button>
            <button type="button" className={ABTN} onClick={() => setDialog('new')}><Plus className="h-4 w-4" /> New RFQ</button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-5">
        <Stat label="Open RFQs" value={s?.open ?? '—'} note={s ? `${s.waiting_on_agents} waiting on agents` : ' '} />
        <Stat label="Not answered in 24h" value={s?.not_answered_24h ?? '—'} tone={s?.not_answered_24h ? 'red' : undefined} note={s?.not_answered_examples[0] || 'all answered'} />
        <Stat label="Quoted this month" value={s?.quoted_this_month ?? '—'} note={s ? `${millions(s.quoted_value_ngn)} quoted value` : ' '} />
        <Stat label="Win rate" value={s?.win_rate !== null && s?.win_rate !== undefined ? `${s.win_rate}%` : '—'} tone="green" note={s ? `${s.won_90d} won of ${s.quoted_90d} quoted · 90 days` : ' '} />
        <Stat label="Avg time to quote" value={duration(s?.avg_minutes_to_quote ?? null)} note="target under 8h" />
      </div>

      <section className={`${ACARD} mt-5 overflow-hidden`}>
        <div className="flex flex-wrap items-center gap-3 p-4">
          <Segmented<StageTab>
            value={stage}
            onChange={(v) => { setStage(v); setPage(1) }}
            options={[
              ['ALL', <span key="a">All <span className="text-[#98A2B3]">{all}</span></span>],
              ...(Object.keys(STAGE) as RfqStage[]).map((k) => [k, <span key={k}>{STAGE[k][0]} <span className="text-[#98A2B3]">{count(k)}</span></span>] as [StageTab, ReactNode]),
            ]}
          />
          <Segmented<ModeTab> value={mode} onChange={(v) => { setMode(v); setPage(1) }} options={[['all', 'Air & sea'], ['AIR', 'Air'], ['SEA', 'Sea']]} />
          <label className="relative ml-auto w-full max-w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98A2B3]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ref, customer or route" aria-label="Search RFQs" className={`${AINPUT} pl-9`} />
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-sm">
            <thead>
              <tr className="border-y border-[#E6E8EE] text-left">
                <th className="px-4 py-3">Ref</th>
                <th className="px-4 py-3">Customer and route</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Cargo</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3"><span className="sr-only">Open</span></th>
              </tr>
            </thead>
            <tbody>
              {list.isLoading && <tr><td colSpan={7} className="px-4 py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-[#5B6675]" /></td></tr>}
              {list.isError && <tr><td colSpan={7} className="px-4 py-10 text-center text-[#B42318]">{apiErrorMessage(list.error)}</td></tr>}
              {!list.isLoading && !list.isError && !rows.length && <tr><td colSpan={7} className="px-4 py-10 text-center text-[#5B6675]">No RFQs here. New requests from the website&apos;s Air and Sea forms land here as New.</td></tr>}
              {rows.map((r) => <Row key={r.id} r={r} />)}
            </tbody>
          </table>
        </div>
        {(list.data?.pages ?? 1) > 1 && (
          <div className="flex items-center justify-between border-t border-[#E6E8EE] px-4 py-3 text-sm text-[#5B6675]">
            <span>Page {page} of {list.data?.pages} · {list.data?.total} RFQs</span>
            <div className="flex gap-2">
              <button type="button" className={ABTN_OUTLINE} disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
              <button type="button" className={ABTN_OUTLINE} disabled={page >= (list.data?.pages ?? 1)} onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </section>

      {dialog === 'new' && <NewRfq onClose={() => setDialog(null)} />}
      {dialog === 'email' && <ImportFromEmail onClose={() => setDialog(null)} />}
    </div>
  )
}

function Row({ r }: { r: RfqRow }) {
  const Icon = r.mode === 'AIR' ? Plane : Ship
  const [label, tone] = STAGE[r.stage]
  const noteColor = r.late || r.follow_up ? 'text-[#B42318]' : 'text-[#5B6675]'
  return (
    <tr className="border-b border-[#EEF0F5] last:border-0 hover:bg-[#F7F8FB]">
      <td className="px-4 py-3.5"><Link href={`/admin/freight-quotes/${r.id}`} className="font-semibold text-[#3D47F2]">{r.job_ref || r.reference}</Link></td>
      <td className="px-4 py-3.5">
        <p className="font-semibold text-[#14202E]">{r.customer}</p>
        <p className="text-xs text-[#5B6675]">{place(r.origin_address)} → {place(r.destination_address)}</p>
      </td>
      <td className={`px-4 py-3.5 font-semibold ${r.mode === 'SEA' ? 'text-[#1E7A43]' : 'text-[#3D47F2]'}`}><span className="inline-flex items-center gap-1.5"><Icon className="h-4 w-4" /> {r.mode === 'AIR' ? 'Air' : 'Sea'}</span></td>
      <td className="px-4 py-3.5">
        <p className="text-[#14202E]">{r.cargo}</p>
        <p className="text-xs text-[#5B6675]">{r.chargeable_weight_kg ? `${r.chargeable_weight_kg} kg ch.` : '—'}</p>
      </td>
      <td className="px-4 py-3.5">
        <Chip tone={tone}>{label}</Chip>
        <p className={`mt-1 text-xs ${noteColor}`}>
          {r.stage === 'WON' && r.order_id ? <Link href={`/admin/orders/${r.order_id}`} className="hover:underline">{r.stage_note}</Link> : r.stage_note}
        </p>
      </td>
      <td className="px-4 py-3.5">
        <span title={r.owner_name || 'No owner yet'} className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${r.owner_name ? 'bg-[#EEF0FF] text-[#3D47F2]' : 'bg-[#F1F3F7] text-[#98A2B3]'}`}>{initials(r.owner_name)}</span>
      </td>
      <td className="px-4 py-3.5 text-right">
        <Link href={`/admin/freight-quotes/${r.id}`} className="inline-flex h-9 items-center rounded-[10px] border border-[#D5D9E2] bg-white px-3 text-sm font-semibold text-[#14202E] hover:bg-[#F7F8FB]">Open</Link>
      </td>
    </tr>
  )
}

const LOADS = ['LCL', '20ft', '40ft', 'RoRo', 'Breakbulk', 'OOG']

function RfqFields({ f, set }: { f: Record<string, string | boolean>; set: (k: string, v: string | boolean) => void }) {
  const t = (k: string) => (e: { target: { value: string } }) => set(k, e.target.value)
  const v = (k: string) => String(f[k] ?? '')
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2"><Segmented<string> value={v('mode')} onChange={(m) => set('mode', m)} options={[['AIR', 'Air freight'], ['SEA', 'Sea freight']]} /></div>
      <label><span className="mb-1 block text-sm font-medium">Company</span><input value={v('customer_company')} onChange={t('customer_company')} className={AINPUT} /></label>
      <label><span className="mb-1 block text-sm font-medium">Contact name</span><input value={v('customer_name')} onChange={t('customer_name')} className={AINPUT} /></label>
      <label><span className="mb-1 block text-sm font-medium">Customer email</span><input type="email" value={v('customer_email')} onChange={t('customer_email')} className={AINPUT} /><span className="mt-1 block text-xs text-[#5B6675]">Linked to their Alcott account if they have one.</span></label>
      <label><span className="mb-1 block text-sm font-medium">Phone</span><input value={v('customer_phone')} onChange={t('customer_phone')} className={AINPUT} /></label>
      <label><span className="mb-1 block text-sm font-medium">Pick-up</span><input required value={v('origin_address')} onChange={t('origin_address')} placeholder="Bao'an, Shenzhen, CN" className={AINPUT} /></label>
      <label><span className="mb-1 block text-sm font-medium">Delivery</span><input required value={v('destination_address')} onChange={t('destination_address')} placeholder="Ikeja, Lagos, NG" className={AINPUT} /></label>
      {f.mode === 'SEA' && (
        <label><span className="mb-1 block text-sm font-medium">Load</span>
          <select value={v('load_type')} onChange={t('load_type')} className={AINPUT}><option value="">Choose</option>{LOADS.map((l) => <option key={l}>{l}</option>)}</select>
        </label>
      )}
      {f.mode === 'SEA' && /ft$/.test(v('load_type')) && <label><span className="mb-1 block text-sm font-medium">Containers</span><input inputMode="numeric" value={v('containers')} onChange={t('containers')} className={AINPUT} /></label>}
      <label><span className="mb-1 block text-sm font-medium">Pieces</span><input inputMode="numeric" value={v('pieces')} onChange={t('pieces')} className={AINPUT} /></label>
      <label><span className="mb-1 block text-sm font-medium">Weight (kg)</span><input inputMode="decimal" value={v('gross_weight_kg')} onChange={t('gross_weight_kg')} className={AINPUT} /></label>
      <label><span className="mb-1 block text-sm font-medium">Volume (cbm)</span><input inputMode="decimal" value={v('volume_cbm')} onChange={t('volume_cbm')} className={AINPUT} /></label>
      <label><span className="mb-1 block text-sm font-medium">Incoterm</span>
        <select value={v('incoterm')} onChange={t('incoterm')} className={AINPUT}><option value="">—</option>{['EXW', 'FCA', 'FOB', 'CFR', 'CIF', 'DAP', 'DDP'].map((i) => <option key={i}>{i}</option>)}</select>
      </label>
      <label><span className="mb-1 block text-sm font-medium">Ready date</span><input type="date" value={v('ready_date')} onChange={t('ready_date')} className={AINPUT} /></label>
      <label><span className="mb-1 block text-sm font-medium">Job number</span><input value={v('job_ref')} onChange={t('job_ref')} placeholder="Next AL number" className={AINPUT} /></label>
      <label className="sm:col-span-2"><span className="mb-1 block text-sm font-medium">Commodity and notes</span><textarea rows={3} value={v('description')} onChange={t('description')} className={`${AINPUT} h-auto py-2`} /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!f.dangerous_goods} onChange={(e) => set('dangerous_goods', e.target.checked)} /> Dangerous goods</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!f.insurance_requested} onChange={(e) => set('insurance_requested', e.target.checked)} /> Insurance requested</label>
    </div>
  )
}

const EMPTY = { mode: 'AIR', customer_company: '', customer_name: '', customer_email: '', customer_phone: '', origin_address: '', destination_address: '', load_type: '', containers: '', pieces: '1', gross_weight_kg: '', volume_cbm: '', incoterm: '', ready_date: '', job_ref: '', description: '', dangerous_goods: false, insurance_requested: false } as Record<string, string | boolean>

const payload = (f: Record<string, string | boolean>, extra: Record<string, unknown> = {}) => {
  const out: Record<string, unknown> = { ...extra }
  for (const [k, v] of Object.entries(f)) if (v !== '' && v !== undefined) out[k] = v
  return out
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14202E]/40 p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#14202E]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 hover:bg-[#F1F3F7]"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

function NewRfq({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const [f, setF] = useState(EMPTY)
  const save = useMutation({ mutationFn: () => rfqApi.create(payload(f)), onSuccess: (q) => router.push(`/admin/freight-quotes/${q.id}`) })
  return (
    <Modal title="New RFQ" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
        {save.isError && <Notice kind="error">{apiErrorMessage(save.error)}</Notice>}
        <RfqFields f={f} set={(k, v) => setF((x) => ({ ...x, [k]: v }))} />
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={ABTN_OUTLINE}>Cancel</button>
          <button type="submit" disabled={save.isPending} className={ABTN}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Create RFQ</button>
        </div>
      </form>
    </Modal>
  )
}

function ImportFromEmail({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState<string | null>(null)
  const [f, setF] = useState(EMPTY)
  const threads = useQuery({ queryKey: ['admin', 'mail', 'threads', 'rfq-import', q], queryFn: () => mailApi.threads({ status: 'OPEN', q: q || undefined }) })
  const save = useMutation({ mutationFn: () => rfqApi.create(payload(f, { thread_id: picked })), onSuccess: (r) => router.push(`/admin/freight-quotes/${r.id}`) })
  const list = (threads.data?.threads ?? []).filter((t) => !t.freight_quote)
  const chosen = list.find((t) => t.id === picked)

  return (
    <Modal title="Import an RFQ from email" onClose={onClose}>
      {!picked ? (
        <>
          <p className="mb-3 text-sm text-[#5B6675]">Pick the customer&apos;s email. Its sender becomes the customer, and the email moves onto the RFQ so replies thread in.</p>
          <label className="relative mb-3 block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98A2B3]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search email" aria-label="Search email" className={`${AINPUT} pl-9`} />
          </label>
          {threads.isError && <Notice kind="error">{apiErrorMessage(threads.error)}</Notice>}
          <ul className="divide-y divide-[#EEF0F5] rounded-xl border border-[#E6E8EE]">
            {threads.isLoading && <li className="p-4 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-[#5B6675]" /></li>}
            {!threads.isLoading && !list.length && <li className="p-4 text-sm text-[#5B6675]">No open emails without an RFQ. Connect a mailbox in Email › Mailboxes if you haven&apos;t.</li>}
            {list.slice(0, 20).map((t) => (
              <li key={t.id}>
                <button type="button" onClick={() => { setPicked(t.id); setF((x) => ({ ...x, job_ref: t.job_ref || '', description: t.snippet || '' })) }} className="w-full px-4 py-3 text-left hover:bg-[#F7F8FB]">
                  <p className="truncate font-semibold text-[#14202E]">{t.subject || '(no subject)'}</p>
                  <p className="truncate text-xs text-[#5B6675]">{t.participants.join(', ')} · {new Date(t.last_message_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</p>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
          <div className="mb-4 rounded-xl bg-[#F7F8FB] p-3 text-sm">
            <p className="font-semibold text-[#14202E]">{chosen?.subject}</p>
            <p className="text-xs text-[#5B6675]">{chosen?.snippet}</p>
            <button type="button" onClick={() => setPicked(null)} className="mt-1 text-xs font-semibold text-[#3D47F2]">Choose another email</button>
          </div>
          {save.isError && <Notice kind="error">{apiErrorMessage(save.error)}</Notice>}
          <p className="mb-3 text-xs text-[#5B6675]">Leave the customer email empty to use the sender&apos;s.</p>
          <RfqFields f={f} set={(k, v) => setF((x) => ({ ...x, [k]: v }))} />
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={onClose} className={ABTN_OUTLINE}>Cancel</button>
            <button type="submit" disabled={save.isPending} className={ABTN}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Create RFQ</button>
          </div>
        </form>
      )}
    </Modal>
  )
}
