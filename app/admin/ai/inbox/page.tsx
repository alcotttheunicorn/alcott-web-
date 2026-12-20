'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Banknote, Loader2, Mail, MessageSquare, RefreshCw, Send, ShieldCheck, Trash2 } from 'lucide-react'
import { ClaudeChip } from '@/components/admin/ClaudeChip'
import { ACARD, ABTN, ABTN_OUTLINE, AINPUT, Chip, Notice, Segmented, Stat } from '@/components/admin/ui'
import { aiApi, aiError, type AiItem, type AiKind } from '@/lib/api/ai-api'

const KIND: Record<AiKind, { label: string; tone: 'b' | 'g' | 'o' | 'r' | 'n'; icon: typeof Mail }> = {
  RFQ: { label: 'RFQ', tone: 'n', icon: Mail },
  AGENT_REPLY: { label: 'Agent reply', tone: 'n', icon: Mail },
  SUPPORT: { label: 'Support', tone: 'n', icon: MessageSquare },
  FINANCE: { label: 'Finance', tone: 'n', icon: Banknote },
  CLAIM: { label: 'Claims', tone: 'n', icon: ShieldCheck },
  OTHER: { label: 'Other', tone: 'n', icon: Mail },
  SPAM: { label: 'Ignored', tone: 'n', icon: Trash2 },
}

export default function AiInboxPage() {
  const qc = useQueryClient()
  const [tab, setTab] = useState<'open' | 'done'>('open')
  const [selected, setSelected] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const stats = useQuery({ queryKey: ['admin', 'ai', 'stats'], queryFn: aiApi.stats, refetchInterval: 60000 })
  const items = useQuery({ queryKey: ['admin', 'ai', 'items', tab], queryFn: () => aiApi.items(tab), refetchInterval: 60000 })
  const list = items.data ?? []
  const withDraft = list.filter((i) => i.draft && i.status === 'OPEN')
  const current = list.find((i) => i.id === selected) ?? withDraft[0] ?? null
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'ai'] })
  const s = stats.data

  const run = useMutation({
    mutationFn: aiApi.run,
    onSuccess: (r) => { setNotice({ kind: 'ok', text: r.skipped ? `Not run: ${r.skipped}.` : r.processed ? `Claude read ${r.processed} new email${r.processed === 1 ? '' : 's'}.` : 'No new email to read.' }); refresh() },
    onError: (e) => setNotice({ kind: 'error', text: aiError(e) }),
  })
  const act = useMutation({
    mutationFn: ({ id, what }: { id: string; what: 'dismiss' | 'undo' }) => (what === 'dismiss' ? aiApi.dismiss(id) : aiApi.undo(id)),
    onSuccess: refresh,
    onError: (e) => setNotice({ kind: 'error', text: aiError(e) }),
  })

  return (
    <div className="p-4 lg:p-6">
      <div className="mb-5 flex flex-col justify-between gap-3.5 lg:flex-row lg:items-start">
        <div>
          <h1 className="flex items-center gap-2.5 text-[26px] font-bold tracking-[-0.4px] text-[#14202E]">AI inbox <ClaudeChip /></h1>
          <p className="mt-1 max-w-3xl text-sm text-[#5B6675]">Claude reads info@alcott.com.ng, sorts it and drafts the next step. Nothing goes to a customer or agent until someone approves it.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={ABTN_OUTLINE} disabled={run.isPending || !s?.enabled} onClick={() => run.mutate()}>{run.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Check mail now</button>
          <Segmented<'open' | 'done'> value={tab} onChange={(t) => { setTab(t); setSelected(null) }} options={[['open', <span key="o">Needs approval <span className="text-[#98A2B3]">{s?.open ?? ''}</span></span>], ['done', <span key="d">Done today <span className="text-[#98A2B3]">{s?.done_today ?? ''}</span></span>]]} />
        </div>
      </div>
      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}
      {s && !s.enabled && <SetupNotice hasKey={s.has_key} hasMailbox={s.shared_mailbox} />}

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Stat label="Emails read today" value={s?.read_today ?? '—'} note={s ? `${s.sorted_automatically} sorted automatically` : ' '} />
        <Stat label="RFQs created" value={s?.rfqs_created ?? '—'} note="from customer emails" />
        <Stat label="Agent rates captured" value={s?.rates_captured ?? '—'} tone="green" note="from emails and PDFs" />
        <Stat label="Drafts waiting" value={s?.drafts_waiting ?? '—'} tone="orange" note="for approval" />
      </div>

      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[1fr_420px]">
        <section className={`${ACARD} overflow-hidden`}>
          {items.isLoading && <p className="p-8 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-[#5B6675]" /></p>}
          {items.isError && <div className="p-4"><Notice kind="error">{aiError(items.error)}</Notice></div>}
          {!items.isLoading && !list.length && <p className="p-8 text-center text-sm text-[#5B6675]">{tab === 'open' ? 'Nothing waiting. New email is read every few minutes.' : 'Nothing done in the last week yet.'}</p>}
          {list.map((i) => <Row key={i.id} i={i} active={current?.id === i.id} onSelect={() => setSelected(i.id)} onDismiss={() => act.mutate({ id: i.id, what: 'dismiss' })} onUndo={() => act.mutate({ id: i.id, what: 'undo' })} />)}
        </section>
        {current?.draft && current.status === 'OPEN' ? (
          <DraftPanel key={current.id} item={current} onDone={(text, kind) => { setNotice({ kind, text }); if (kind === 'ok') { setSelected(null); refresh() } }} />
        ) : (
          <aside className={`${ACARD} p-5 text-sm text-[#5B6675]`}>Pick an item with a draft to read and approve it here.</aside>
        )}
      </div>
    </div>
  )
}

function SetupNotice({ hasKey, hasMailbox }: { hasKey: boolean; hasMailbox: boolean }) {
  return (
    <div className="mb-5 rounded-2xl border border-[#F5D0B5] bg-[#FFF7F0] p-5 text-sm text-[#14202E]">
      <p className="font-semibold">The AI inbox is off.</p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-[#475467]">
        <li className={hasKey ? 'line-through opacity-60' : ''}>Add ANTHROPIC_API_KEY on Render (the same key the customer assistant uses).</li>
        <li className={hasMailbox ? 'line-through opacity-60' : ''}>Connect info@alcott.com.ng in <Link href="/admin/email/settings" className="font-semibold text-[#3D47F2]">Email › Mailboxes</Link>.</li>
        <li>Switch on AI inbox in <Link href="/admin/ai/settings" className="font-semibold text-[#3D47F2]">AI settings</Link>.</li>
      </ol>
    </div>
  )
}

function actionFor(i: AiItem): { label: string; href?: string; select?: boolean; primary: boolean } | null {
  switch (i.action) {
    case 'REVIEW_RFQ_DRAFT': return i.status === 'OPEN' ? { label: 'Review draft', select: true, primary: true } : i.freight_quote_id ? { label: 'Open RFQ', href: `/admin/freight-quotes/${i.freight_quote_id}`, primary: false } : null
    case 'REVIEW_REPLY': return i.status === 'OPEN' ? { label: 'Review reply', select: true, primary: true } : { label: 'Open email', href: `/admin/email?thread=${i.thread_id}`, primary: false }
    case 'OPEN_RFQ': return i.freight_quote_id ? { label: 'Open RFQ', href: `/admin/freight-quotes/${i.freight_quote_id}`, primary: i.status === 'OPEN' } : null
    case 'CHECK_COSTS': return { label: 'Check costs', href: '/admin/finance', primary: i.status === 'OPEN' }
    case 'REVIEW_CLAIM': return { label: 'Review claim', href: i.claim_id ? `/admin/claims?id=${i.claim_id}` : '/admin/claims', primary: i.status === 'OPEN' }
    default: return { label: 'Open email', href: `/admin/email?thread=${i.thread_id}`, primary: false }
  }
}

function Row({ i, active, onSelect, onDismiss, onUndo }: { i: AiItem; active: boolean; onSelect: () => void; onDismiss: () => void; onUndo: () => void }) {
  const k = KIND[i.kind]
  const Icon = k.icon
  const a = actionFor(i)
  const btn = (primary: boolean) => (primary ? 'inline-flex h-9 items-center whitespace-nowrap rounded-[10px] bg-[#3D47F2] px-3 text-sm font-semibold text-white hover:bg-[#2A33D6]' : 'inline-flex h-9 items-center whitespace-nowrap rounded-[10px] border border-[#D5D9E2] bg-white px-3 text-sm font-semibold text-[#14202E] hover:bg-[#F7F8FB]')
  return (
    <div className={`flex gap-3.5 border-b border-[#EEF0F5] px-5 py-4 last:border-0 ${active ? 'bg-[#F5F6FF]' : ''}`}>
      <span className="mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-full bg-[#EEF0FF] text-[#3D47F2]"><Icon className="h-4 w-4" /></span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2"><b className="text-[#14202E]">{i.title}</b> <Chip tone={k.tone}>{k.label}</Chip></p>
        <p className="mt-1 text-sm text-[#475467]">{i.summary}</p>
        {i.error && <p className="mt-1 text-xs text-[#B42318]">{i.error}</p>}
        {i.email && <p className="mt-1 text-xs text-[#98A2B3]">{i.email.from_name || i.email.from_address} · {new Date(i.email.sent_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</p>}
      </div>
      <div className="flex flex-none flex-col items-end gap-2 self-center">
        {i.action === 'UNDO_SPAM' ? (
          <button type="button" className={btn(false)} onClick={onUndo}>Undo</button>
        ) : a ? (
          a.select ? <button type="button" className={btn(a.primary)} onClick={onSelect}>{a.label}</button> : <Link href={a.href!} className={btn(a.primary)}>{a.label}</Link>
        ) : null}
        {i.status === 'OPEN' && !i.draft && <button type="button" onClick={onDismiss} className="text-xs font-semibold text-[#5B6675] hover:text-[#14202E]">Mark done</button>}
      </div>
    </div>
  )
}

function DraftPanel({ item, onDone }: { item: AiItem; onDone: (text: string, kind: 'ok' | 'error') => void }) {
  const d = item.draft!
  const isRfq = d.kind === 'RFQ_AGENTS'
  const [editing, setEditing] = useState(false)
  const [to, setTo] = useState((d.to ?? []).join(', '))
  const [cc, setCc] = useState((d.cc ?? []).join(', '))
  const [subject, setSubject] = useState(d.subject ?? '')
  const [body, setBody] = useState(d.body ?? '')
  const [note, setNote] = useState('')
  useEffect(() => { setEditing(false) }, [item.id])
  const send = useMutation({
    mutationFn: () => aiApi.approve(item.id, isRfq ? { note: note.trim() || undefined } : { to: to.split(/[,;\s]+/).filter(Boolean), cc: cc.split(/[,;\s]+/).filter(Boolean), subject, body }),
    onSuccess: (r) => onDone(r.result, 'ok'),
    onError: (e) => onDone(aiError(e), 'error'),
  })
  const field = 'block text-xs text-[#5B6675]'
  return (
    <aside className={`${ACARD} self-start overflow-hidden xl:sticky xl:top-24`}>
      <div className="flex items-center justify-between gap-2 border-b border-[#E6E8EE] px-5 py-4">
        <h2 className="text-[16px] font-semibold text-[#14202E]">{isRfq ? `Draft · RFQ ${item.rfq_ref ?? ''} to agents` : `Draft · reply to ${d.to?.[0] ?? 'customer'}`}</h2>
        <ClaudeChip />
      </div>
      <div className="space-y-3.5 px-5 py-4 text-sm">
        <div><span className={field}>From</span><p className="text-[15px] text-[#14202E]">info@alcott.com.ng</p></div>
        {isRfq ? (
          <div>
            <span className={field}>To {d.agent_ids?.length ?? 0} agent{d.agent_ids?.length === 1 ? '' : 's'} (one email each, no customer details)</span>
            <p className="text-[15px] text-[#14202E]">{d.agent_names?.join(', ') || 'No agents in that country yet. Add them on the RFQ page.'}</p>
            {item.freight_quote_id && <Link href={`/admin/freight-quotes/${item.freight_quote_id}`} className="text-xs font-semibold text-[#3D47F2]">Change agents on the RFQ page</Link>}
          </div>
        ) : editing ? (
          <>
            <label className="block"><span className={field}>To</span><input value={to} onChange={(e) => setTo(e.target.value)} className={AINPUT} /></label>
            <label className="block"><span className={field}>Cc</span><input value={cc} onChange={(e) => setCc(e.target.value)} className={AINPUT} /></label>
          </>
        ) : (
          <div><span className={field}>To</span><p className="text-[15px] text-[#14202E]">{to}{cc ? ` · cc ${cc}` : ''}</p></div>
        )}
        {editing && !isRfq ? (
          <label className="block"><span className={field}>Subject</span><input value={subject} onChange={(e) => setSubject(e.target.value)} className={AINPUT} /></label>
        ) : (
          <div><span className={field}>Subject</span><p className="text-[15px] text-[#14202E]">{subject}</p></div>
        )}
        {editing && !isRfq ? (
          <textarea aria-label="Message" rows={9} value={body} onChange={(e) => setBody(e.target.value)} className={`${AINPUT} h-auto py-2.5 leading-relaxed`} />
        ) : (
          <div className="whitespace-pre-line rounded-xl bg-[#F7F8FB] p-3.5 text-[14px] leading-relaxed text-[#14202E]">{body}</div>
        )}
        {isRfq && editing && (
          <label className="block"><span className={field}>Add a note for the agents (optional)</span><textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={`${AINPUT} h-auto py-2`} /></label>
        )}
        {isRfq && <p className="text-xs text-[#5B6675]">Agents get the cargo details from the RFQ with this reference.</p>}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button type="button" className={ABTN_OUTLINE} onClick={() => setEditing((x) => !x)}>{editing ? 'Done editing' : 'Edit'}</button>
          <button type="button" className={ABTN} disabled={send.isPending || (isRfq && !d.agent_ids?.length)} onClick={() => { if (window.confirm(isRfq ? `Send the RFQ to ${d.agent_ids?.length} agent(s)?` : `Send this reply to ${to}?`)) send.mutate() }}>
            {send.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Approve and send
          </button>
        </div>
      </div>
    </aside>
  )
}
