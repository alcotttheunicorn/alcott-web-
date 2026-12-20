'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { ACARD, ABTN, AINPUT, Chip, Notice } from '@/components/admin/ui'
import { ClaudeChip } from '@/components/admin/ClaudeChip'
import { aiApi, aiError, type AiSettings } from '@/lib/api/ai-api'

const FEATURE_INFO: Record<string, [string, string]> = {
  assistant: ['App, website and WhatsApp chat', 'Answers, quotes and bookings. Payment always confirmed by the customer.'],
  inbox: ['Reads info@alcott.com.ng', 'Sorts mail, creates RFQs, drafts replies.'],
  rate_capture: ['From emails and PDFs', 'Adds rates to RFQ comparisons.'],
  support_drafts: ['AI inbox', 'Drafts replies for staff to send.'],
  snap_parcel: ['Customer app camera', 'Size, weight and category from a photo. Coming with the next app release.'],
  daily_brief: ['Every morning', 'Written from the admin numbers and emailed to the team.'],
  voice: ['Rider app', 'English, Pidgin, Yorùbá, Hausa, Igbo. Coming with the rider app.'],
}
const NOT_READY = new Set(['snap_parcel', 'voice'])

const RULES: [string, 'approve' | 'never' | 'auto'][] = [
  ['Quotes and prices sent to customers', 'approve'],
  ['Emails to agents', 'approve'],
  ['Refunds and wallet changes', 'never'],
  ['Support replies', 'approve'],
  ['Tracking answers to customers', 'auto'],
  ['Claims decisions', 'never'],
  ['Logging agent rates on an RFQ', 'auto'],
  ['Filing spam away (undo any time)', 'auto'],
]
const RULE: Record<string, [string, 'b' | 'r' | 'g']> = { approve: ['A person approves', 'b'], never: ['Never by Claude', 'r'], auto: ['Automatic', 'g'] }

function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} className={`relative h-6 w-11 flex-none rounded-full transition disabled:opacity-40 ${on ? 'bg-[#3D47F2]' : 'bg-[#D5D9E2]'}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  )
}

export default function AiSettingsPage() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['admin', 'ai', 'settings'], queryFn: aiApi.settings })
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const save = useMutation({
    mutationFn: aiApi.saveSettings,
    onSuccess: (s) => { qc.setQueryData(['admin', 'ai', 'settings'], s); qc.invalidateQueries({ queryKey: ['admin', 'ai', 'stats'] }); setNotice({ kind: 'ok', text: 'Saved.' }) },
    onError: (e) => setNotice({ kind: 'error', text: aiError(e) }),
  })
  const s = q.data

  return (
    <div className="p-4 lg:p-6">
      <div className="mb-5">
        <h1 className="flex items-center gap-2.5 text-[26px] font-bold tracking-[-0.4px] text-[#14202E]">AI settings <ClaudeChip /></h1>
        <p className="mt-1 text-sm text-[#5B6675]">What Claude can do, what it needs approval for, and what it costs</p>
      </div>
      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}
      {s && !s.has_key && <div className="mb-5"><Notice kind="error">ANTHROPIC_API_KEY is not set on Render, so every AI feature is off. Add it in Render › Environment, then come back.</Notice></div>}
      {q.isLoading ? <Loader2 className="h-5 w-5 animate-spin text-[#5B6675]" /> : q.isError ? <Notice kind="error">{aiError(q.error, 'Only a super admin can change AI settings.')}</Notice> : s && (
        <div className="grid items-start gap-5 xl:grid-cols-[1fr_380px]">
          <div className="space-y-5">
            <section className={`${ACARD} overflow-hidden`}>
              <h2 className="border-b border-[#E6E8EE] px-5 py-4 text-[17px] font-semibold text-[#14202E]">Features</h2>
              {Object.entries(s.options.features).map(([key, f]) => {
                const [where, what] = FEATURE_INFO[key] ?? ['', '']
                return (
                  <div key={key} className="flex items-center gap-4 border-b border-[#EEF0F5] px-5 py-4 last:border-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px]"><b className="text-[#14202E]">{f.label}</b> <span className="text-xs text-[#5B6675]">· {key === 'daily_brief' ? `Every day at ${s.brief_hour}:00` : where}</span></p>
                      <p className="text-sm text-[#475467]">{key === 'daily_brief' && s.brief_recipients.length ? `Sent to ${s.brief_recipients.join(', ')}.` : what}</p>
                    </div>
                    <Toggle label={f.label} on={Boolean(s.features[key])} disabled={save.isPending || (NOT_READY.has(key) && !s.features[key])} onChange={(v) => save.mutate({ features: { [key]: v } })} />
                  </div>
                )
              })}
            </section>
            <section className={`${ACARD} overflow-hidden`}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E8EE] px-5 py-4">
                <h2 className="text-[17px] font-semibold text-[#14202E]">Who decides</h2>
                <span className="text-xs text-[#5B6675]">Approvals are recorded in Activity logs</span>
              </div>
              <table className="w-full text-sm">
                <thead><tr className="border-b border-[#E6E8EE] text-left"><th className="px-5 py-3">Action</th><th className="px-5 py-3">Rule</th></tr></thead>
                <tbody>
                  {RULES.map(([a, r]) => <tr key={a} className="border-b border-[#EEF0F5] last:border-0"><td className="px-5 py-3.5 text-[#14202E]">{a}</td><td className="px-5 py-3.5"><Chip tone={RULE[r][1]}>{RULE[r][0]}</Chip></td></tr>)}
                </tbody>
              </table>
              <p className="border-t border-[#E6E8EE] px-5 py-3 text-xs text-[#5B6675]">These rules are fixed so nothing goes out to a customer or agent, and no money moves, without a person.</p>
            </section>
          </div>
          <div className="space-y-5">
            <Spend s={s} onSave={(p) => save.mutate(p)} saving={save.isPending} />
            <Brief s={s} onSave={(p) => save.mutate(p)} saving={save.isPending} />
            <section className={`${ACARD} p-5`}>
              <h2 className="text-[17px] font-semibold text-[#14202E]">Assistant voice</h2>
              <label className="mt-3 block text-sm"><span className="mb-1.5 block font-semibold text-[#14202E]">Tone</span>
                <select value={s.tone} onChange={(e) => save.mutate({ tone: e.target.value })} className={AINPUT}>{Object.entries(s.options.tones).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              </label>
              <label className="mt-3 block text-sm"><span className="mb-1.5 block font-semibold text-[#14202E]">Hand over to a person when</span>
                <select value={s.handover} onChange={(e) => save.mutate({ handover: e.target.value })} className={AINPUT}>{Object.entries(s.options.handovers).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              </label>
            </section>
            <section className={`${ACARD} p-5`}>
              <h2 className="text-[17px] font-semibold text-[#14202E]">Data</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#475467]">Customer data is used only to answer that customer, and Claude never sees card numbers or passwords. Anthropic does not train models on data sent through the API by default. A customer&apos;s shipment details go into a support draft only when the email comes from that customer.</p>
              <p className="mt-2 text-xs text-[#5B6675]">Model: {s.model}</p>
            </section>
          </div>
        </div>
      )}
    </div>
  )
}

function Spend({ s, onSave, saving }: { s: AiSettings; onSave: (p: Partial<AiSettings>) => void; saving: boolean }) {
  const [cap, setCap] = useState(String(s.monthly_cap_usd))
  const pct = s.monthly_cap_usd ? Math.min(100, Math.round((s.spend.total / s.monthly_cap_usd) * 100)) : 100
  return (
    <section className={`${ACARD} p-5`}>
      <h2 className="text-[17px] font-semibold text-[#14202E]">Monthly spend</h2>
      <p className="mt-2 text-[32px] font-bold text-[#14202E]">${s.spend.total.toFixed(2)} <span className="text-base font-medium text-[#5B6675]">of ${s.monthly_cap_usd} cap</span></p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#EEF0F5]"><div className={`h-full rounded-full ${pct >= 80 ? 'bg-[#F0782B]' : 'bg-[#3D47F2]'}`} style={{ width: `${pct}%` }} /></div>
      <p className="mt-2 text-xs text-[#5B6675]">{s.spend.calls ? `Customer assistant ${s.spend.assistant_pct}% · AI inbox ${s.spend.inbox_pct}% · other ${s.spend.other_pct}% · ${s.spend.calls} calls` : 'No AI use yet this month.'}</p>
      <form className="mt-4" onSubmit={(e) => { e.preventDefault(); onSave({ monthly_cap_usd: Number(cap) }) }}>
        <span className="mb-1.5 block text-sm font-semibold text-[#14202E]">Monthly cap (USD)</span>
        <div className="flex gap-2"><input inputMode="decimal" aria-label="Monthly cap in dollars" value={cap} onChange={(e) => setCap(e.target.value.replace(/[^0-9.]/g, ''))} className={AINPUT} /><button type="submit" className={ABTN} disabled={saving || cap === String(s.monthly_cap_usd) || cap === ''}>Save</button></div>
      </form>
      <label className="mt-3 flex items-center gap-2.5 text-sm text-[#14202E]"><input type="checkbox" className="h-4 w-4" checked={s.alert_at_80} onChange={(e) => onSave({ alert_at_80: e.target.checked })} /> Email super admins at 80%</label>
      <p className="mt-2 text-xs text-[#5B6675]">AI features pause at the cap. Spend is an estimate from token counts; the Anthropic console has the exact bill.</p>
    </section>
  )
}

function Brief({ s, onSave, saving }: { s: AiSettings; onSave: (p: { brief_hour?: number; brief_recipients?: string }) => void; saving: boolean }) {
  const [hour, setHour] = useState(String(s.brief_hour))
  const [to, setTo] = useState(s.brief_recipients.join(', '))
  return (
    <section className={`${ACARD} p-5`}>
      <h2 className="text-[17px] font-semibold text-[#14202E]">Daily brief</h2>
      <form className="mt-3 space-y-3 text-sm" onSubmit={(e) => { e.preventDefault(); onSave({ brief_hour: Number(hour), brief_recipients: to }) }}>
        <label className="block"><span className="mb-1.5 block font-semibold text-[#14202E]">Time (Lagos)</span>
          <select value={hour} onChange={(e) => setHour(e.target.value)} className={AINPUT}>{Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>)}</select>
        </label>
        <label className="block"><span className="mb-1.5 block font-semibold text-[#14202E]">Email it to</span>
          <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="you@alcott.com.ng, ops@alcott.com.ng" className={AINPUT} />
        </label>
        <button type="submit" className={ABTN} disabled={saving}>Save</button>
      </form>
    </section>
  )
}
