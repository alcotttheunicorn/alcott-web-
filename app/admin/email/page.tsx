'use client'

import Link from 'next/link'
import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, ArrowLeft, CheckCircle2, Inbox, Loader2, Mail, PenSquare, RefreshCw, RotateCcw, Search, Send, Settings, User } from 'lucide-react'
import { ABTN, ABTN_OUTLINE, AINPUT } from '@/components/admin/ui'
import { Attachments, ComposeDialog, FilePicker, MessageBody } from '@/components/admin/mail/MailParts'
import { useProfile } from '@/hooks/use-profile'
import { mailApi, mailError, shortDate, type MailThread, type ThreadFilters } from '@/lib/api/mail-api'

type View = 'open' | 'mine' | 'unassigned' | 'done'
const VIEWS: [View, string][] = [['open', 'Open'], ['mine', 'Assigned to me'], ['unassigned', 'Not assigned'], ['done', 'Done']]

function LinkField({ label, value, placeholder, onSave, href }: { label: string; value: string; placeholder: string; onSave: (v: string) => Promise<void>; href?: string | null }) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(value)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => setText(value), [value])
  const save = async () => {
    setBusy(true)
    setErr('')
    try { await onSave(text.trim()); setEditing(false) } catch (e) { setErr(mailError(e)) } finally { setBusy(false) }
  }
  return (
    <div className="text-sm">
      <p className="text-[11px] font-bold uppercase tracking-wider text-[#5B6675]">{label}</p>
      {editing ? (
        <div className="mt-1 flex gap-1.5">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} className={`${AINPUT} h-9`} autoFocus onKeyDown={(e) => e.key === 'Enter' && save()} />
          <button type="button" onClick={save} disabled={busy} className="h-9 rounded-lg bg-[#14202E] px-3 text-xs font-bold text-white">{busy ? '…' : 'Save'}</button>
        </div>
      ) : (
        <div className="mt-0.5 flex items-center gap-2">
          {value ? (href ? <Link href={href} className="font-semibold text-[#3D47F2] hover:underline">{value}</Link> : <span className="font-semibold text-[#14202E]">{value}</span>) : <span className="text-[#9AA3B2]">Not linked</span>}
          <button type="button" onClick={() => setEditing(true)} className="text-xs font-semibold text-[#5B6675] hover:text-[#3D47F2]">{value ? 'Change' : 'Link'}</button>
        </div>
      )}
      {err ? <p className="mt-1 text-xs text-[#B42318]" role="alert">{err}</p> : null}
    </div>
  )
}

function ThreadPanel({ id, onBack, staff }: { id: string; onBack: () => void; staff: { id: string; name: string }[] }) {
  const qc = useQueryClient()
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ['admin', 'mail', 'thread', id], queryFn: () => mailApi.thread(id) })
  const [text, setText] = useState('')
  const [replyAll, setReplyAll] = useState(true)
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => { qc.invalidateQueries({ queryKey: ['admin', 'mail', 'threads'] }) }, [data?.thread.id, qc])

  if (isLoading) return <div className="flex h-64 items-center justify-center text-[#5B6675]"><Loader2 className="animate-spin" /></div>
  if (isError || !data) return <p className="p-6 text-sm text-[#B42318]">{mailError(error, "Couldn't open this conversation.")}</p>
  const t = data.thread
  const update = async (p: Record<string, unknown>) => {
    await mailApi.updateThread(t.id, p)
    await refetch()
    qc.invalidateQueries({ queryKey: ['admin', 'mail', 'threads'] })
  }
  const last = data.messages[data.messages.length - 1]
  const send = async () => {
    setBusy(true)
    setErr('')
    try {
      await mailApi.reply(t.id, { text, reply_all: replyAll }, files)
      setText('')
      setFiles([])
      await refetch()
      qc.invalidateQueries({ queryKey: ['admin', 'mail', 'threads'] })
    } catch (e) {
      setErr(mailError(e, "The reply wasn't sent."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-[#EEF0F5] p-4">
        <button type="button" onClick={onBack} className="mb-2 inline-flex items-center gap-1 text-sm font-semibold text-[#5B6675] lg:hidden"><ArrowLeft size={15} /> All emails</button>
        <h2 className="text-lg font-bold leading-snug text-[#14202E]">{t.subject}</h2>
        <p className="text-xs text-[#5B6675]">{t.account.address} · {t.message_count} message{t.message_count === 1 ? '' : 's'}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="assign">Assigned to</label>
          <select id="assign" value={t.assigned_to_id || ''} onChange={(e) => update({ assigned_to_id: e.target.value || null })} className="h-9 rounded-lg border border-[#DDE0EA] bg-white px-2 text-sm">
            <option value="">Not assigned</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          {t.status === 'OPEN' ? (
            <button type="button" onClick={() => update({ status: 'DONE' })} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#DDE0EA] px-3 text-sm font-semibold hover:border-[#1E7A43] hover:text-[#1E7A43]"><CheckCircle2 size={15} /> Mark done</button>
          ) : (
            <button type="button" onClick={() => update({ status: 'OPEN' })} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#DDE0EA] px-3 text-sm font-semibold hover:border-[#3D47F2]"><RotateCcw size={15} /> Reopen</button>
          )}
          <button type="button" onClick={() => update({ is_unread: true }).then(onBack)} className="inline-flex h-9 items-center rounded-lg px-3 text-sm font-semibold text-[#5B6675] hover:bg-[#F1F3F7]">Mark unread</button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#F8F9FC] p-3 sm:grid-cols-4">
          <LinkField label="Freight quote" value={t.freight_quote?.reference || ''} placeholder="FQ-10045" href={t.freight_quote ? `/admin/freight-quotes/${t.freight_quote.id}` : null} onSave={(v) => update({ freight_quote_ref: v })} />
          <LinkField label="Job number" value={t.job_ref || ''} placeholder="AL3236" onSave={(v) => update({ job_ref: v })} />
          <LinkField label="Shipment" value={t.shipment?.tracking_id || ''} placeholder="Tracking number" href={t.shipment ? `/admin/orders/${t.shipment.id}` : null} onSave={(v) => update({ tracking_id: v })} />
          <LinkField label="Shop & Ship" value={t.shop_order?.reference || ''} placeholder="SS12345678" href={t.shop_order ? `/admin/shop/${t.shop_order.id}` : null} onSave={(v) => update({ shop_order_ref: v })} />
        </div>
        {t.agent ? <p className="mt-2 text-xs text-[#5B6675]">Freight agent: <Link href="/admin/agents" className="font-semibold text-[#3D47F2]">{t.agent.company}</Link></p> : null}
      </div>

      <ol className="flex-1 space-y-3 overflow-y-auto bg-[#FBFBFD] p-4">
        {data.messages.map((m) => (
          <li key={m.id} className={`rounded-xl border p-4 ${m.direction === 'OUT' ? 'border-[#DCE0FF] bg-[#F7F8FF]' : 'border-[#EEF0F5] bg-white'}`}>
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm">
                <span className="font-bold text-[#14202E]">{m.from_name || m.from_address}</span>
                {m.from_name ? <span className="text-[#5B6675]"> &lt;{m.from_address}&gt;</span> : null}
                {m.sent_by_name ? <span className="ml-1 rounded bg-[#EEF0FF] px-1.5 py-0.5 text-[11px] font-semibold text-[#3D47F2]">sent by {m.sent_by_name}</span> : null}
              </p>
              <time className="text-xs text-[#5B6675]" dateTime={m.sent_at}>{new Date(m.sent_at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time>
            </div>
            <p className="mb-3 text-xs text-[#5B6675]">To {m.to.join(', ') || '—'}{m.cc.length ? ` · Cc ${m.cc.join(', ')}` : ''}</p>
            <MessageBody message={m} />
            <Attachments message={m} />
          </li>
        ))}
      </ol>

      <div className="border-t border-[#EEF0F5] bg-white p-4">
        <label htmlFor="reply" className="sr-only">Reply</label>
        <textarea id="reply" value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder={`Reply to ${last?.direction === 'IN' ? last.from_name || last.from_address : 'this conversation'}…`} className="w-full rounded-xl border border-[#DDE0EA] p-3 text-sm outline-none focus:border-[#3D47F2] focus:ring-2 focus:ring-[#3D47F2]/20" />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5 text-sm text-[#14202E]"><input type="checkbox" checked={replyAll} onChange={(e) => setReplyAll(e.target.checked)} /> Reply all</label>
            <FilePicker files={files} onChange={setFiles} />
          </div>
          <button type="button" onClick={send} disabled={busy || !text.trim()} className={ABTN}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Send from {t.account.address}</button>
        </div>
        {err ? <p className="mt-2 rounded-lg bg-[#FDECEA] px-3 py-2 text-sm text-[#B42318]" role="alert">{err}</p> : null}
      </div>
    </div>
  )
}

function ThreadRow({ t, active, onOpen }: { t: MailThread; active: boolean; onOpen: () => void }) {
  return (
    <li>
      <button type="button" onClick={onOpen} aria-current={active ? 'true' : undefined} className={`block w-full border-b border-[#EEF0F5] px-4 py-3 text-left ${active ? 'bg-[#EEF0FF]' : 'hover:bg-[#F8F9FC]'}`}>
        <div className="flex items-baseline justify-between gap-2">
          <span className={`min-w-0 flex-1 truncate text-sm ${t.is_unread ? 'font-bold text-[#14202E]' : 'font-medium text-[#14202E]'}`}>
            {t.is_unread ? <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-[#3D47F2]" aria-label="Unread" /> : null}
            {t.agent?.company || t.participants[0] || '(no sender)'}
          </span>
          <span className="flex-none text-xs text-[#5B6675]">{shortDate(t.last_message_at)}</span>
        </div>
        <p className={`truncate text-sm ${t.is_unread ? 'font-semibold text-[#14202E]' : 'text-[#14202E]'}`}>{t.subject}{t.message_count > 1 ? <span className="ml-1 text-xs font-normal text-[#5B6675]">({t.message_count})</span> : null}</p>
        <p className="truncate text-xs text-[#5B6675]">{t.snippet}</p>
        <div className="mt-1 flex flex-wrap gap-1">
          {t.freight_quote?.reference ? <span className="rounded bg-[#EEF0FF] px-1.5 py-0.5 text-[10px] font-bold text-[#3D47F2]">{t.freight_quote.reference}</span> : null}
          {t.job_ref ? <span className="rounded bg-[#FFF1E6] px-1.5 py-0.5 text-[10px] font-bold text-[#B4470C]">{t.job_ref}</span> : null}
          {t.shop_order?.reference ? <span className="rounded bg-[#E6F4EC] px-1.5 py-0.5 text-[10px] font-bold text-[#1E6B3C]">{t.shop_order.reference}</span> : null}
          {t.assigned_to_name ? <span className="inline-flex items-center gap-0.5 rounded bg-[#F1F3F7] px-1.5 py-0.5 text-[10px] font-semibold text-[#5B6675]"><User size={10} aria-hidden="true" />{t.assigned_to_name}</span> : null}
        </div>
      </button>
    </li>
  )
}

function EmailContent() {
  const router = useRouter()
  const params = useSearchParams()
  const qc = useQueryClient()
  const { profile } = useProfile()
  const canSend = !profile?.admin_permissions || profile.admin_permissions.areas.mail === 'EDIT'
  const [view, setView] = useState<View>('open')
  const [accountId, setAccountId] = useState<string>('')
  const [text, setText] = useState('')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<string | null>(params.get('thread'))
  const [composing, setComposing] = useState(false)
  const [syncing, setSyncing] = useState(false)

  const accounts = useQuery({ queryKey: ['admin', 'mail', 'accounts'], queryFn: mailApi.accounts })
  const staff = useQuery({ queryKey: ['admin', 'mail', 'staff'], queryFn: mailApi.staff, staleTime: 600_000 })
  const filters: ThreadFilters = {
    account_id: accountId || undefined,
    status: view === 'done' ? 'DONE' : 'OPEN',
    mine: view === 'mine',
    unassigned: view === 'unassigned',
    q: q || undefined,
    page,
  }
  const threads = useQuery({ queryKey: ['admin', 'mail', 'threads', filters], queryFn: () => mailApi.threads(filters), refetchInterval: 60_000 })

  const syncNow = async () => {
    setSyncing(true)
    try { await mailApi.sync() } catch { /* errors show on the mailbox */ } finally {
      setSyncing(false)
      qc.invalidateQueries({ queryKey: ['admin', 'mail'] })
    }
  }
  // Fetch new mail when the page opens and every 2 minutes while it stays open.
  useEffect(() => {
    syncNow()
    const t = window.setInterval(syncNow, 120_000)
    return () => window.clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const open = (id: string | null) => {
    setSelected(id)
    router.replace(id ? `/admin/email?thread=${id}` : '/admin/email', { scroll: false })
  }

  const list = accounts.data?.accounts ?? []
  const broken = list.filter((a) => a.last_error)

  if (accounts.data && !list.length) {
    return (
      <div className="p-4 lg:p-6">
        <div className="mx-auto max-w-xl rounded-2xl border border-[#E6E8EE] bg-white p-8 text-center">
          <Mail className="mx-auto mb-3 text-[#3D47F2]" size={32} aria-hidden="true" />
          <h1 className="text-xl font-extrabold text-[#14202E]">Connect Alcott email</h1>
          <p className="mt-2 text-sm text-[#5B6675]">Read and answer info@, the Gmail account and your own mailbox here, with every email filed under its quote, order or job number.</p>
          <Link href="/admin/email/settings" className={`${ABTN} mt-5`}><Settings size={16} /> Connect a mailbox</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-[calc(100vh-64px)] flex-col p-4 lg:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#14202E]">Email</h1>
          <p className="text-sm text-[#5B6675]">{list.map((a) => a.address).join(' · ')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={syncNow} disabled={syncing} className={ABTN_OUTLINE}><RefreshCw size={15} className={syncing ? 'animate-spin' : ''} /> {syncing ? 'Checking…' : 'Check for mail'}</button>
          <Link href="/admin/email/settings" className={ABTN_OUTLINE}><Settings size={15} /> Mailboxes</Link>
          {canSend ? <button type="button" onClick={() => setComposing(true)} className={ABTN}><PenSquare size={15} /> New email</button> : null}
        </div>
      </div>

      {broken.length ? (
        <p className="mb-3 flex items-start gap-2 rounded-xl bg-[#FFF6E5] px-3 py-2 text-sm text-[#8A5300]" role="alert">
          <AlertTriangle size={16} className="mt-0.5 flex-none" aria-hidden="true" />
          <span>{broken.map((a) => `${a.address}: ${a.last_error}`).join(' · ')} <Link href="/admin/email/settings" className="font-semibold underline">Fix in Mailboxes</Link></span>
        </p>
      ) : null}

      <div className="grid min-h-0 flex-1 overflow-hidden rounded-2xl border border-[#E6E8EE] bg-white lg:grid-cols-[minmax(320px,400px)_1fr]">
        <aside className={`flex min-h-0 flex-col border-r border-[#EEF0F5] ${selected ? 'hidden lg:flex' : 'flex'}`}>
          <div className="space-y-2 border-b border-[#EEF0F5] p-3">
            <div className="flex gap-1 overflow-x-auto">
              {VIEWS.map(([v, label]) => (
                <button key={v} type="button" onClick={() => { setView(v); setPage(1) }} className={`h-8 flex-none rounded-lg px-2.5 text-xs font-semibold ${view === v ? 'bg-[#14202E] text-white' : 'text-[#5B6675] hover:bg-[#F1F3F7]'}`}>{label}</button>
              ))}
            </div>
            <div className="flex gap-2">
              <select value={accountId} onChange={(e) => { setAccountId(e.target.value); setPage(1) }} aria-label="Mailbox" className="h-9 w-40 flex-none rounded-lg border border-[#DDE0EA] bg-white px-2 text-xs">
                <option value="">All mailboxes</option>
                {list.map((a) => <option key={a.id} value={a.id}>{a.address}{a.unread ? ` (${a.unread})` : ''}</option>)}
              </select>
              <form onSubmit={(e) => { e.preventDefault(); setQ(text.trim()); setPage(1) }} className="relative flex-1" role="search">
                <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#5B6675]" aria-hidden="true" />
                <label htmlFor="mail-q" className="sr-only">Search email</label>
                <input id="mail-q" value={text} onChange={(e) => setText(e.target.value)} placeholder="Subject, sender, AL3236" className="h-9 w-full rounded-lg border border-[#DDE0EA] pl-8 pr-2 text-xs outline-none focus:border-[#3D47F2]" />
              </form>
            </div>
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {threads.isLoading ? <li className="p-6 text-center text-sm text-[#5B6675]">Loading…</li> : null}
            {threads.isError ? <li className="p-6 text-center text-sm text-[#B42318]">{mailError(threads.error, "Couldn't load email.")}</li> : null}
            {threads.data && !threads.data.threads.length ? (
              <li className="p-8 text-center text-sm text-[#5B6675]"><Inbox className="mx-auto mb-2 text-[#9AA3B2]" aria-hidden="true" />{q ? `Nothing matches “${q}”.` : view === 'done' ? 'Nothing marked done yet.' : 'All caught up.'}</li>
            ) : null}
            {(threads.data?.threads ?? []).map((t) => <ThreadRow key={t.id} t={t} active={t.id === selected} onOpen={() => open(t.id)} />)}
          </ul>
          {threads.data && threads.data.pages > 1 ? (
            <div className="flex items-center justify-between border-t border-[#EEF0F5] px-3 py-2 text-xs">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded px-2 py-1 font-semibold disabled:opacity-40">Newer</button>
              <span className="text-[#5B6675]">Page {page} of {threads.data.pages}</span>
              <button type="button" disabled={page >= threads.data.pages} onClick={() => setPage((p) => p + 1)} className="rounded px-2 py-1 font-semibold disabled:opacity-40">Older</button>
            </div>
          ) : null}
        </aside>
        <section className={`min-h-0 ${selected ? 'flex flex-col' : 'hidden lg:flex lg:items-center lg:justify-center'}`}>
          {selected ? <ThreadPanel key={selected} id={selected} onBack={() => open(null)} staff={staff.data ?? []} /> : <p className="text-sm text-[#5B6675]">Choose a conversation.</p>}
        </section>
      </div>

      {composing && accounts.data ? <ComposeDialog accounts={list} onClose={() => setComposing(false)} onSent={(id) => { setComposing(false); if (id) open(id) }} /> : null}
    </div>
  )
}

export default function AdminEmailPage() {
  return (
    <Suspense fallback={null}>
      <EmailContent />
    </Suspense>
  )
}
