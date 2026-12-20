'use client'

import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Search, Send, Star, Upload } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ABTN, ABTN_OUTLINE, ACARD, AINPUT, AdminTitle, Notice, Segmented, Stat } from '@/components/admin/ui'
import { importAgents, listAgents, requestAgentRates, saveAgent, type AgentNetwork, type FreightAgent } from '@/lib/api/admin-ops-api'
import { rfqApi } from '@/lib/api/rfq-api'
import { apiErrorMessage } from '@/lib/api/dashboard-api'

const NETWORKS: AgentNetwork[] = ['DIRECT', 'FIATA', 'WCA', 'JCTRANS', 'OTHER']
const SERVICES = ['AIR', 'SEA', 'ROAD', 'CUSTOMS', 'BREAKBULK']
const NET_STYLE: Record<string, string> = { DIRECT: 'bg-[#F1F3F7] text-[#3A4654]', FIATA: 'bg-[#EEF0FF] text-[#3D47F2]', WCA: 'bg-[#E6F4EC] text-[#1E6B3C]', JCTRANS: 'bg-[#FFF1E6] text-[#B4470C]', OTHER: 'bg-[#F1F3F7] text-[#5B6675]' }
const title = (s: string) => s.charAt(0) + s.slice(1).toLowerCase()

function Stars({ n }: { n?: number | null }) {
  return (
    <span className="inline-flex" aria-label={n ? `${n} of 5` : 'Not rated'}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={13} className={n && i <= n ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-[#CBD0DB]'} />)}
    </span>
  )
}

function AgentForm({ agent, onDone }: { agent: FreightAgent | null; onDone: () => void }) {
  const qc = useQueryClient()
  const [f, setF] = useState({
    company: agent?.company ?? '', contact_name: agent?.contact_name ?? '', email: agent?.email ?? '', cc_emails: agent?.cc_emails ?? '',
    phone: agent?.phone ?? '', country: agent?.country ?? '', city: agent?.city ?? '', network: agent?.network ?? 'DIRECT',
    services: agent?.services ?? ['AIR'], lanes: agent?.lanes ?? '', payment_terms: agent?.payment_terms ?? '', notes: agent?.notes ?? '',
    rating: agent?.rating ?? 0, is_active: agent?.is_active ?? true,
  })
  const [error, setError] = useState('')
  const save = useMutation({
    mutationFn: () => saveAgent(agent?.id ?? null, { ...f, rating: f.rating || null } as Partial<FreightAgent>),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'agents'] }); onDone() },
    onError: (e) => setError(apiErrorMessage(e)),
  })
  const set = (patch: Partial<typeof f>) => setF((x) => ({ ...x, ...patch }))
  const L = 'grid gap-1 text-sm font-semibold text-[#14202E]'
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); setError(''); save.mutate() }}>
      <label className={L}>Company<input className={AINPUT} value={f.company} onChange={(e) => set({ company: e.target.value })} /></label>
      <label className={L}>Contact name<input className={AINPUT} value={f.contact_name} onChange={(e) => set({ contact_name: e.target.value })} /></label>
      <label className={L}>Email<input type="email" className={AINPUT} value={f.email} onChange={(e) => set({ email: e.target.value })} /></label>
      <label className={L}>CC emails (comma-separated)<input className={AINPUT} value={f.cc_emails} onChange={(e) => set({ cc_emails: e.target.value })} /></label>
      <label className={L}>Country (2 letters)<input maxLength={2} className={`${AINPUT} uppercase`} value={f.country} onChange={(e) => set({ country: e.target.value.toUpperCase() })} placeholder="CN" /></label>
      <label className={L}>City<input className={AINPUT} value={f.city} onChange={(e) => set({ city: e.target.value })} /></label>
      <label className={L}>Phone<input className={AINPUT} value={f.phone} onChange={(e) => set({ phone: e.target.value })} /></label>
      <label className={L}>Network
        <select className={AINPUT} value={f.network} onChange={(e) => set({ network: e.target.value as AgentNetwork })}>{NETWORKS.map((n) => <option key={n} value={n}>{n === 'JCTRANS' ? 'JCtrans' : n === 'DIRECT' ? 'Direct' : n === 'OTHER' ? 'Other' : n}</option>)}</select>
      </label>
      <fieldset className="sm:col-span-2">
        <legend className="mb-1 text-sm font-semibold text-[#14202E]">Services</legend>
        <div className="flex flex-wrap gap-3">
          {SERVICES.map((s) => (
            <label key={s} className="flex items-center gap-1.5 text-sm">
              <input type="checkbox" checked={f.services.includes(s)} onChange={(e) => set({ services: e.target.checked ? [...f.services, s] : f.services.filter((x) => x !== s) })} /> {title(s)}
            </label>
          ))}
        </div>
      </fieldset>
      <label className={`${L} sm:col-span-2`}>Lanes<input className={AINPUT} value={f.lanes} onChange={(e) => set({ lanes: e.target.value })} placeholder="China → Lagos, air and sea" /></label>
      <label className={L}>Payment terms<input className={AINPUT} value={f.payment_terms} onChange={(e) => set({ payment_terms: e.target.value })} placeholder="Prepaid before release" /></label>
      <label className={L}>Rating
        <select className={AINPUT} value={f.rating} onChange={(e) => set({ rating: Number(e.target.value) })}><option value={0}>Not rated</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}</select>
      </label>
      <label className={`${L} sm:col-span-2`}>Notes<textarea rows={3} className={`${AINPUT} h-auto py-2`} value={f.notes} onChange={(e) => set({ notes: e.target.value })} /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.is_active} onChange={(e) => set({ is_active: e.target.checked })} /> Active (shows when sending RFQs)</label>
      {error && <p role="alert" className="text-sm text-[#B42318] sm:col-span-2">{error}</p>}
      <button type="submit" disabled={save.isPending} className={`${ABTN} sm:col-span-2`}>{save.isPending ? 'Saving…' : agent ? 'Save agent' : 'Add agent'}</button>
    </form>
  )
}

/** Paste CSV with a header row: company,email,country,city,contact_name,network,services,phone */
function ImportForm({ onDone }: { onDone: (msg: string) => void }) {
  const qc = useQueryClient()
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const run = useMutation({
    mutationFn: () => {
      const lines = text.trim().split(/\r?\n/).filter(Boolean)
      const header = lines.shift()?.split(',').map((h) => h.trim().toLowerCase()) ?? []
      const rows = lines.map((line) => {
        const cells = line.split(',').map((c) => c.trim())
        const row: Record<string, unknown> = {}
        header.forEach((h, i) => { if (cells[i]) row[h] = h === 'services' ? cells[i].split(/[;|/]/) : h === 'network' ? cells[i].toUpperCase() : cells[i] })
        return row
      })
      return importAgents(rows)
    },
    onSuccess: (r) => { qc.invalidateQueries({ queryKey: ['admin', 'agents'] }); onDone(`Imported ${r.created}, skipped ${r.skipped} already saved${r.errors.length ? `, ${r.errors.length} rows had problems (first: row ${r.errors[0].row}, ${r.errors[0].message})` : ''}.`) },
    onError: (e) => setError(apiErrorMessage(e)),
  })
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); setError(''); run.mutate() }}>
      <p className="text-sm text-[#5B6675]">Paste rows from a spreadsheet as CSV. First row is the header: <code>company,email,country,city,contact_name,network,services,phone</code>. Use semicolons between services (Air;Sea). Agents whose email is already saved are skipped.</p>
      <textarea rows={10} className={`${AINPUT} h-auto py-2 font-mono text-xs`} value={text} onChange={(e) => setText(e.target.value)} />
      {error && <p role="alert" className="text-sm text-[#B42318]">{error}</p>}
      <button type="submit" disabled={run.isPending || !text.trim()} className={ABTN}>{run.isPending ? 'Importing…' : 'Import'}</button>
    </form>
  )
}

const countryName = (code: string) => {
  try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code } catch { return code }
}

/** Sends one of the open RFQs to this agent, from info@ when it is connected. */
function SendRfq({ agent, onDone }: { agent: FreightAgent; onDone: (msg: string) => void }) {
  const open = useQuery({ queryKey: ['admin', 'rfqs', 'open-for-agent'], queryFn: () => Promise.all([rfqApi.list({ stage: 'NEW' }), rfqApi.list({ stage: 'GETTING_RATES' })]).then(([a, b]) => [...a.rows, ...b.rows]) })
  const [pick, setPick] = useState('')
  const [error, setError] = useState('')
  const send = useMutation({
    mutationFn: () => requestAgentRates(pick, [agent.id]),
    onSuccess: (r) => onDone(r.sent.length ? `RFQ sent to ${agent.company}.` : `Not sent: ${r.failed[0]?.message ?? 'unknown error'}`),
    onError: (e) => setError(apiErrorMessage(e)),
  })
  const rows = open.data ?? []
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (pick) send.mutate() }}>
      <p className="text-sm text-[#5B6675]">Pick an open RFQ. The agent gets the cargo details only, never the customer&apos;s name or contacts.</p>
      {open.isLoading ? <p className="text-sm text-[#5B6675]">Loading…</p> : !rows.length ? <p className="text-sm text-[#5B6675]">No open RFQs waiting for rates.</p> : (
        <ul className="max-h-72 divide-y divide-[#EEF0F5] overflow-y-auto rounded-xl border border-[#E6E8EE]">
          {rows.map((r) => (
            <li key={r.id}>
              <label className="flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-[#F7F8FB]">
                <input type="radio" name="rfq" className="mt-1" checked={pick === r.id} onChange={() => setPick(r.id)} />
                <span className="text-sm"><b className="text-[#14202E]">{r.job_ref || r.reference}</b> · {r.mode === 'AIR' ? 'Air' : 'Sea'} · {r.route}<span className="block text-xs text-[#5B6675]">{r.cargo}</span></span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {error && <p role="alert" className="text-sm text-[#B42318]">{error}</p>}
      <button type="submit" disabled={!pick || send.isPending} className={ABTN}>{send.isPending ? 'Sending…' : 'Send RFQ'}</button>
    </form>
  )
}

export default function AdminAgentsPage() {
  const [country, setCountry] = useState('')
  const [network, setNetwork] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<FreightAgent | 'new' | null>(null)
  const [importing, setImporting] = useState(false)
  const [selected, setSelected] = useState<FreightAgent | null>(null)
  const [msg, setMsg] = useState('')
  const { data, isLoading, error } = useQuery({ queryKey: ['admin', 'agents', country, network], queryFn: () => listAgents({ country: country || undefined, network: network === 'all' ? undefined : network }) })

  const agents = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = data?.agents ?? []
    return q ? list.filter((a) => [a.company, a.city, a.email, a.contact_name].some((v) => v?.toLowerCase().includes(q))) : list
  }, [data, search])

  const all = data?.agents ?? []
  const withRfqs = all.filter((a) => a.rfqs_90d)
  const replyRate = withRfqs.length ? Math.round(withRfqs.reduce((s, a) => s + (a.reply_rate ?? 0), 0) / withRfqs.length) : null
  const fastest = all.filter((a) => a.avg_reply_hours !== null && a.avg_reply_hours !== undefined).sort((a, b) => (a.avg_reply_hours ?? 0) - (b.avg_reply_hours ?? 0))[0]
  const waitingAgents = all.filter((a) => (a.waiting_on ?? []).length > 0)
  const noReply = waitingAgents.length
  const waitingRefs = [...new Set(waitingAgents.flatMap((a) => a.waiting_on ?? []))]
  const [sending, setSending] = useState<FreightAgent | null>(null)

  return (
    <div className="p-4 lg:p-6">
      <AdminTitle
        title="Freight agents"
        badge="NEW"
        subtitle="Your forwarder partners by country. Pick them when you send an RFQ."
        actions={<>
          <button type="button" className={ABTN_OUTLINE} onClick={() => setImporting(true)}><Upload size={16} /> Import CSV</button>
          <button type="button" className={ABTN} onClick={() => setEditing('new')}><Plus size={16} /> Add agent</button>
        </>}
      />
      {msg && <Notice kind="ok">{msg}</Notice>}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Agents" value={all.length} note={`in ${data?.countries.length ?? 0} countries`} />
        <Stat label="Replied to RFQs" value={replyRate === null ? '—' : `${replyRate}%`} note="last 90 days" tone={replyRate !== null ? 'green' : undefined} />
        <Stat label="Fastest reply" value={fastest ? fastest.company : '—'} note={fastest ? `about ${fastest.avg_reply_hours} hours` : 'log rates to measure'} />
        <Stat label="No reply yet" value={noReply} note={waitingRefs.length ? waitingRefs.slice(0, 3).join(', ') : 'everyone has replied'} tone={noReply ? 'orange' : undefined} />
      </div>

      <div className={`${ACARD} overflow-hidden`}>
        <div className="flex flex-wrap items-center gap-3 border-b border-[#EEF0F5] p-4">
          <Segmented<string> value={country} onChange={setCountry} options={[['', `All countries · ${(data?.countries ?? []).reduce((a, c) => a + c.count, 0)}`], ...(data?.countries ?? []).slice(0, 6).map((c) => [c.country, `${countryName(c.country)} · ${c.count}`] as [string, string])]} />
          {(data?.countries ?? []).length > 6 && (
            <select className={`${AINPUT} w-auto`} value={(data?.countries ?? []).slice(0, 6).some((c) => c.country === country) ? '' : country} onChange={(e) => setCountry(e.target.value)} aria-label="More countries">
              <option value="">More countries</option>
              {(data?.countries ?? []).slice(6).map((c) => <option key={c.country} value={c.country}>{countryName(c.country)} · {c.count}</option>)}
            </select>
          )}
          <Segmented value={network} onChange={setNetwork} options={[['all', 'All'], ['FIATA', 'FIATA'], ['WCA', 'WCA'], ['JCTRANS', 'JCtrans'], ['DIRECT', 'Direct']]} />
          <label className="relative ml-auto"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A94A6]" /><span className="sr-only">Search agents</span>
            <input className={`${AINPUT} w-60 pl-8`} placeholder="Agent, city or email" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
        </div>
        {isLoading ? <p className="p-6 text-sm text-[#5B6675]">Loading…</p> : error ? <p className="p-6 text-sm text-[#B42318]">{apiErrorMessage(error)}</p> : agents.length === 0 ? (
          <p className="p-6 text-sm text-[#5B6675]">No agents yet. Add them one by one or import your list.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-[#F8F9FC] text-[11px] font-bold uppercase tracking-wider text-[#5B6675]">
                <tr><th className="px-4 py-2.5">Agent</th><th className="px-3 py-2.5">Network</th><th className="px-3 py-2.5">Services</th><th className="px-3 py-2.5 text-right">RFQs</th><th className="px-3 py-2.5 text-right">Replied</th><th className="px-3 py-2.5 text-right">Reply time</th><th className="px-3 py-2.5">Rating</th><th className="px-3 py-2.5">Last used</th><th className="px-4 py-2.5" /></tr>
              </thead>
              <tbody>
                {agents.map((a) => (
                  <tr key={a.id} onClick={() => setSelected(a)} className={`cursor-pointer border-t border-[#EEF0F5] ${selected?.id === a.id ? 'bg-[#F3F5FF]' : 'hover:bg-[#F8F9FC]'} ${a.is_active ? '' : 'opacity-60'}`}>
                    <td className="px-4 py-3"><b className="block text-[#14202E]">{a.company}</b><span className="text-xs text-[#5B6675]">{[a.city, a.country].filter(Boolean).join(', ')}</span></td>
                    <td className="px-3 py-3"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${NET_STYLE[a.network]}`}>{a.network === 'JCTRANS' ? 'JCtrans' : a.network === 'DIRECT' ? 'Direct' : a.network === 'OTHER' ? 'Other' : a.network}</span></td>
                    <td className="px-3 py-3 text-[#3A4654]">{a.services.map(title).join(' · ') || '—'}</td>
                    <td className="px-3 py-3 text-right">{a.rfqs_90d ?? 0}</td>
                    <td className="px-3 py-3 text-right">{a.reply_rate === null || a.reply_rate === undefined ? '—' : `${a.reply_rate}%`}</td>
                    <td className="px-3 py-3 text-right">{a.avg_reply_hours === null || a.avg_reply_hours === undefined ? '—' : a.avg_reply_hours < 24 ? `${Math.round(a.avg_reply_hours)}h` : `${Math.round(a.avg_reply_hours / 24)}d`}</td>
                    <td className="px-3 py-3"><Stars n={a.rating} /></td>
                    <td className="px-3 py-3 text-[#3A4654]">{a.last_used ? new Date(a.last_used).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '—'}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button type="button" onClick={(e) => { e.stopPropagation(); setSending(a) }} className="h-8 rounded-[10px] border border-[#D5D9E2] bg-white px-3 text-xs font-semibold text-[#14202E] hover:bg-[#F7F8FB]">RFQ</button>
                      <button type="button" onClick={(e) => { e.stopPropagation(); setEditing(a) }} className="ml-1 rounded-lg p-1.5 text-[#5B6675] hover:bg-[#EEF0FF] hover:text-[#3D47F2]" aria-label={`Edit ${a.company}`}><Pencil size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <div className={`${ACARD} mt-6 p-5`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold text-[#14202E]">Agent profile · {selected.company}</h2>
            <div className="flex gap-2">
              <button type="button" className={ABTN_OUTLINE} onClick={() => setEditing(selected)}><Pencil size={15} /> Edit</button>
              <button type="button" className={ABTN} onClick={() => setSending(selected)}><Send size={15} /> Send RFQ</button>
            </div>
          </div>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Contact', selected.contact_name || '—'], ['Email', selected.email], ['Lanes', selected.lanes || '—'], ['Payment terms', selected.payment_terms || '—'],
              ['Phone', selected.phone || '—'], ['CC', selected.cc_emails || '—'],
              ['Last rate', selected.last_rate ? `${selected.last_rate.currency} ${selected.last_rate.total.toLocaleString()}${selected.last_rate.routing ? ` via ${selected.last_rate.routing}` : ''}` : '—'],
              ['Notes', selected.notes || '—'],
            ].map(([k, v]) => <div key={k}><dt className="text-[#5B6675]">{k}</dt><dd className="mt-0.5 font-semibold text-[#14202E] break-words">{v}</dd></div>)}
          </dl>
        </div>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => { if (!o) setEditing(null) }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>{editing === 'new' ? 'Add an agent' : 'Edit agent'}</DialogTitle></DialogHeader>
          {editing !== null && <AgentForm agent={editing === 'new' ? null : editing} onDone={() => { setEditing(null); setSelected(null) }} />}
        </DialogContent>
      </Dialog>
      <Dialog open={sending !== null} onOpenChange={(o) => { if (!o) setSending(null) }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Send an RFQ to {sending?.company}</DialogTitle></DialogHeader>
          {sending && <SendRfq agent={sending} onDone={(m) => { setSending(null); setMsg(m) }} />}
        </DialogContent>
      </Dialog>
      <Dialog open={importing} onOpenChange={setImporting}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader><DialogTitle>Import agents</DialogTitle></DialogHeader>
          <ImportForm onDone={(m) => { setImporting(false); setMsg(m) }} />
        </DialogContent>
      </Dialog>
    </div>
  )
}
