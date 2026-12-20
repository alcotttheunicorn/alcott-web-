'use client'

import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Send, Trash2 } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ABTN, ABTN_OUTLINE, ACARD, AINPUT } from './ui'
import { addQuoteRate, deleteQuoteRate, listAgents, listQuoteRates, requestAgentRates, type AgentRate } from '@/lib/api/admin-ops-api'
import { apiErrorMessage } from '@/lib/api/dashboard-api'

const fmt = (cur: string, n?: number | null) => (n === null || n === undefined ? '—' : `${cur === 'USD' ? '$' : cur === 'NGN' ? '₦' : `${cur} `}${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`)

export function AgentRatesPanel({ quoteId, mode, selectedId, onSelect }: {
  quoteId: string
  mode: 'AIR' | 'SEA'
  selectedId: string | null
  onSelect: (rate: AgentRate | null) => void
}) {
  const qc = useQueryClient()
  const key = ['admin', 'quote-rates', quoteId]
  const { data } = useQuery({ queryKey: key, queryFn: () => listQuoteRates(quoteId) })
  const [adding, setAdding] = useState(false)
  const [asking, setAsking] = useState(false)
  const [msg, setMsg] = useState('')
  const rates = data?.rates ?? []
  const lowest = rates.length ? Math.min(...rates.filter((r) => r.currency === rates[0].currency).map((r) => r.total)) : null
  const waiting = (data?.requests ?? []).filter((q) => !rates.some((r) => r.agent_id === q.agent_id))

  const replied = (r: AgentRate) => {
    const asked = (data?.requests ?? []).find((x) => x.agent_id === r.agent_id)
    if (!asked) return `Logged ${new Date(r.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`
    const h = Math.max(0, (new Date(r.created_at).getTime() - new Date(asked.sent_at).getTime()) / 3600000)
    return `Replied ${h < 1 ? 'within the hour' : h < 48 ? `in ${Math.round(h)}h` : `in ${Math.round(h / 24)}d`}`
  }
  const remove = useMutation({ mutationFn: (id: string) => deleteQuoteRate(quoteId, id), onSuccess: () => qc.invalidateQueries({ queryKey: key }) })

  return (
    <section className={`${ACARD} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-2 p-4">
        <h2 className="text-[17px] font-semibold text-[#14202E]">Agent rates</h2>
        <div className="flex gap-2">
          <button type="button" className={ABTN_OUTLINE} onClick={() => setAdding(true)}><Plus size={15} /> Add a rate by hand</button>
          <button type="button" className={ABTN} onClick={() => setAsking(true)}><Send size={15} /> {(data?.requests ?? []).length ? 'Ask more agents' : 'Ask agents'}</button>
        </div>
      </div>
      {msg && <p role="status" className="mx-4 mb-3 rounded-lg bg-[#E6F4EC] p-2.5 text-sm text-[#1E6B3C]">{msg}</p>}
      {rates.length === 0 && waiting.length === 0 ? (
        <p className="border-t border-[#EEF0F5] p-4 text-sm text-[#5B6675]">No rates yet. Send the RFQ to your agents, then log their replies here.</p>
      ) : (
        <div className="overflow-x-auto border-t border-[#EEF0F5]">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[#F8F9FC] text-[11px] font-bold uppercase tracking-wider text-[#5B6675]">
              <tr><th className="w-10 px-4 py-2.5"><span className="sr-only">Use</span></th><th className="px-3 py-2.5">Agent</th><th className="px-3 py-2.5">Routing</th><th className="px-3 py-2.5 text-right">{mode === 'AIR' ? 'Per kg' : 'Rate'}</th><th className="px-3 py-2.5 text-right">Extras</th><th className="px-3 py-2.5 text-right">Total</th><th className="px-3 py-2.5">Transit</th><th className="px-3 py-2.5">Valid to</th><th className="px-3 py-2.5" /></tr>
            </thead>
            <tbody>
              {rates.map((r) => (
                <tr key={r.id} className={`border-t border-[#EEF0F5] ${selectedId === r.id ? 'bg-[#F3F5FF]' : ''}`}>
                  <td className="px-4 py-3"><input type="radio" name="chosen-rate" aria-label={`Use ${r.agent?.company}`} checked={selectedId === r.id} onChange={() => onSelect(r)} /></td>
                  <td className="px-3 py-3"><b className="block text-[#14202E]">{r.agent?.company}</b><span className="text-xs text-[#5B6675]">{replied(r)}</span></td>
                  <td className="px-3 py-3 text-[#3A4654]">{r.routing || '—'}</td>
                  <td className="px-3 py-3 text-right">{fmt(r.currency, r.rate_per_kg)}</td>
                  <td className="px-3 py-3 text-right">{fmt(r.currency, r.extras)}</td>
                  <td className="px-3 py-3 text-right"><b>{fmt(r.currency, r.total)}</b>{r.total === lowest && rates.length > 1 && <span className="block text-xs font-semibold text-[#1E7A43]">Lowest</span>}</td>
                  <td className="px-3 py-3 text-[#3A4654]">{r.transit_time || '—'}</td>
                  <td className="px-3 py-3 text-[#3A4654]">{r.valid_until ? new Date(r.valid_until).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '—'}</td>
                  <td className="px-3 py-3 text-right"><button type="button" aria-label="Remove rate" onClick={() => { if (window.confirm('Remove this rate?')) { if (selectedId === r.id) onSelect(null); remove.mutate(r.id) } }} className="rounded p-1.5 text-[#8A94A6] hover:bg-[#FDECEA] hover:text-[#B42318]"><Trash2 size={15} /></button></td>
                </tr>
              ))}
              {waiting.map((w) => (
                <tr key={w.id} className="border-t border-[#EEF0F5] text-[#8A94A6]">
                  <td className="px-4 py-3" />
                  <td className="px-3 py-3"><b className="block text-[#5B6675]">{w.agent.company}</b><span className="text-xs text-[#B4470C]">Waiting · asked {new Date(w.sent_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span></td>
                  <td className="px-3 py-3" colSpan={7}>—</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Log an agent&apos;s rate</DialogTitle></DialogHeader>
          <AddRateForm quoteId={quoteId} onDone={() => { setAdding(false); qc.invalidateQueries({ queryKey: key }) }} />
        </DialogContent>
      </Dialog>
      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader><DialogTitle>Send the RFQ to agents</DialogTitle></DialogHeader>
          <AskAgentsForm quoteId={quoteId} mode={mode} alreadyAsked={(data?.requests ?? []).map((r) => r.agent_id)} onDone={(m) => { setAsking(false); setMsg(m); qc.invalidateQueries({ queryKey: key }) }} />
        </DialogContent>
      </Dialog>
    </section>
  )
}

function AddRateForm({ quoteId, onDone }: { quoteId: string; onDone: () => void }) {
  const { data } = useQuery({ queryKey: ['admin', 'agents', '', 'all'], queryFn: () => listAgents() })
  const [f, setF] = useState({ agent_id: '', currency: 'USD', routing: '', rate_per_kg: '', extras: '', total: '', transit_time: '', valid_until: '', notes: '' })
  const [error, setError] = useState('')
  const save = useMutation({ mutationFn: () => addQuoteRate(quoteId, f), onSuccess: onDone, onError: (e) => setError(apiErrorMessage(e)) })
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }))
  const L = 'grid gap-1 text-sm font-semibold text-[#14202E]'
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); setError(''); save.mutate() }}>
      <label className={`${L} sm:col-span-2`}>Agent
        <select className={AINPUT} value={f.agent_id} onChange={(e) => set({ agent_id: e.target.value })}><option value="">Choose…</option>{(data?.agents ?? []).map((a) => <option key={a.id} value={a.id}>{a.company} · {a.country}</option>)}</select>
      </label>
      <label className={L}>Currency<select className={AINPUT} value={f.currency} onChange={(e) => set({ currency: e.target.value })}>{['USD', 'NGN', 'EUR', 'GBP', 'CNY'].map((c) => <option key={c}>{c}</option>)}</select></label>
      <label className={L}>Routing<input className={AINPUT} value={f.routing} onChange={(e) => set({ routing: e.target.value })} placeholder="SZX–LEJ–BRU–LOS" /></label>
      <label className={L}>Rate per kg / unit<input type="number" step="any" className={AINPUT} value={f.rate_per_kg} onChange={(e) => set({ rate_per_kg: e.target.value })} /></label>
      <label className={L}>Extras<input type="number" step="any" className={AINPUT} value={f.extras} onChange={(e) => set({ extras: e.target.value })} /></label>
      <label className={L}>Total (all in)<input type="number" step="any" className={AINPUT} value={f.total} onChange={(e) => set({ total: e.target.value })} /></label>
      <label className={L}>Transit<input className={AINPUT} value={f.transit_time} onChange={(e) => set({ transit_time: e.target.value })} placeholder="5–7 days" /></label>
      <label className={L}>Valid until<input type="date" className={AINPUT} value={f.valid_until} onChange={(e) => set({ valid_until: e.target.value })} /></label>
      <label className={`${L} sm:col-span-2`}>Notes (what the extras cover)<input className={AINPUT} value={f.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Customs $45, handling $30" /></label>
      {error && <p role="alert" className="text-sm text-[#B42318] sm:col-span-2">{error}</p>}
      <button type="submit" disabled={save.isPending} className={`${ABTN} sm:col-span-2`}>{save.isPending ? 'Saving…' : 'Save rate'}</button>
    </form>
  )
}

function AskAgentsForm({ quoteId, mode, alreadyAsked, onDone }: { quoteId: string; mode: 'AIR' | 'SEA'; alreadyAsked: string[]; onDone: (m: string) => void }) {
  const { data } = useQuery({ queryKey: ['admin', 'agents', '', 'all'], queryFn: () => listAgents() })
  const service = mode === 'AIR' ? 'AIR' : 'SEA'
  const agents = useMemo(() => (data?.agents ?? []).filter((a) => a.is_active && (a.services.length === 0 || a.services.includes(service))), [data, service])
  const [picked, setPicked] = useState<string[]>([])
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const send = useMutation({
    mutationFn: () => requestAgentRates(quoteId, picked, note.trim() || undefined),
    onSuccess: (r) => onDone(`RFQ sent to ${r.sent.length} agent${r.sent.length === 1 ? '' : 's'}${r.failed.length ? `; ${r.failed.length} failed (${r.failed.map((f) => f.company).join(', ')})` : ''}. Replies go to info@alcott.com.ng.`),
    onError: (e) => setError(apiErrorMessage(e)),
  })
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); setError(''); send.mutate() }}>
      <p className="text-sm text-[#5B6675]">Each agent gets their own email with the cargo details and your reference. The customer&apos;s name and contact details are not included.</p>
      <div className="max-h-72 space-y-1 overflow-y-auto rounded-lg border border-[#EEF0F5] p-2">
        {agents.length === 0 ? <p className="p-2 text-sm text-[#5B6675]">No active {service.toLowerCase()} agents. Add some under Freight agents.</p> : agents.map((a) => (
          <label key={a.id} className="flex items-center gap-2 rounded-lg p-2 text-sm hover:bg-[#F8F9FC]">
            <input type="checkbox" checked={picked.includes(a.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, a.id] : picked.filter((x) => x !== a.id))} />
            <span className="flex-1"><b>{a.company}</b> <span className="text-[#5B6675]">· {[a.city, a.country].filter(Boolean).join(', ')}</span></span>
            {alreadyAsked.includes(a.id) && <span className="text-xs text-[#5B6675]">asked before</span>}
          </label>
        ))}
      </div>
      <label className="grid gap-1 text-sm font-semibold text-[#14202E]">Extra note (optional)<textarea rows={3} className={`${AINPUT} h-auto py-2`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Cargo ready 15 Dec. Please include origin charges." /></label>
      {error && <p role="alert" className="text-sm text-[#B42318]">{error}</p>}
      <button type="submit" disabled={send.isPending || picked.length === 0} className={`${ABTN} w-full`}>{send.isPending ? 'Sending…' : `Send to ${picked.length} agent${picked.length === 1 ? '' : 's'}`}</button>
    </form>
  )
}
