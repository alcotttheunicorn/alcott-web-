'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, Paperclip, Send, X } from 'lucide-react'
import { ABTN, ABTN_OUTLINE, AINPUT } from '@/components/admin/ui'
import { fileSize, mailApi, mailError, type MailAccount, type MailMessage } from '@/lib/api/mail-api'

/**
 * An email's own HTML, shown in a locked frame: no scripts, nothing from the
 * mail can reach admin. Links open in a new tab.
 */
export function MessageBody({ message }: { message: MailMessage }) {
  const [tall, setTall] = useState(false)
  if (message.html) {
    const doc = `<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>body{font-family:Arial,sans-serif;font-size:14px;color:#14202E;margin:0;padding:4px;word-wrap:break-word}img{max-width:100%;height:auto}blockquote{margin:0 0 0 8px;padding-left:8px;border-left:2px solid #DDE0EA;color:#5B6675}</style></head><body>${message.html}</body></html>`
    return (
      <div>
        <iframe
          title={`Email from ${message.from_name || message.from_address}`}
          srcDoc={doc}
          sandbox="allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="no-referrer"
          className={`w-full rounded-lg border border-[#EEF0F5] bg-white ${tall ? 'h-[75vh]' : 'h-72'}`}
        />
        <button type="button" onClick={() => setTall((t) => !t)} className="mt-1 text-xs font-semibold text-[#3D47F2] hover:underline">
          {tall ? 'Show less' : 'Show the whole email'}
        </button>
      </div>
    )
  }
  return <p className="whitespace-pre-wrap break-words text-sm text-[#14202E]">{message.text || '(no text)'}</p>
}

export function Attachments({ message }: { message: MailMessage }) {
  const [busy, setBusy] = useState<number | null>(null)
  const [err, setErr] = useState('')
  if (!message.attachments?.length) return null
  return (
    <div className="mt-3">
      <ul className="flex flex-wrap gap-2">
        {message.attachments.map((a) => (
          <li key={a.index}>
            <button
              type="button"
              disabled={busy !== null}
              onClick={async () => {
                setBusy(a.index)
                setErr('')
                try { await mailApi.download(message.id, a) } catch (e) { setErr(mailError(e, "Couldn't download the file.")) } finally { setBusy(null) }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDE0EA] bg-[#F8F9FC] px-2.5 py-1.5 text-xs font-semibold text-[#14202E] hover:border-[#3D47F2]"
            >
              {busy === a.index ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : <Paperclip size={13} aria-hidden="true" />}
              {a.filename} <span className="font-normal text-[#5B6675]">{fileSize(a.size)}</span>
            </button>
          </li>
        ))}
      </ul>
      {err ? <p className="mt-1 text-xs text-[#B42318]" role="alert">{err}</p> : null}
    </div>
  )
}

export function FilePicker({ files, onChange }: { files: File[]; onChange: (f: File[]) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input ref={ref} type="file" multiple className="hidden" onChange={(e) => { onChange([...files, ...Array.from(e.target.files || [])].slice(0, 10)); e.target.value = '' }} />
      <button type="button" onClick={() => ref.current?.click()} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-semibold text-[#5B6675] hover:bg-[#F1F3F7] hover:text-[#14202E]">
        <Paperclip size={15} aria-hidden="true" /> Attach
      </button>
      {files.map((f, i) => (
        <span key={`${f.name}-${i}`} className="inline-flex items-center gap-1 rounded-lg bg-[#F1F3F7] px-2 py-1 text-xs">
          {f.name} <span className="text-[#5B6675]">{fileSize(f.size)}</span>
          <button type="button" aria-label={`Remove ${f.name}`} onClick={() => onChange(files.filter((_, j) => j !== i))} className="rounded p-0.5 hover:bg-white"><X size={12} /></button>
        </span>
      ))}
    </div>
  )
}

/** A new email from a connected mailbox. Pass a quote or order to file it under that record. */
export function ComposeDialog({
  accounts,
  initial,
  onClose,
  onSent,
}: {
  accounts: MailAccount[]
  initial?: { to?: string; subject?: string; text?: string; freight_quote_id?: string; shop_order_id?: string }
  onClose: () => void
  onSent: (threadId: string | null) => void
}) {
  const qc = useQueryClient()
  const usable = accounts.filter((a) => a.is_active)
  const [accountId, setAccountId] = useState(usable.find((a) => /^info@/i.test(a.address))?.id || usable[0]?.id || '')
  const [to, setTo] = useState(initial?.to || '')
  const [cc, setCc] = useState('')
  const [subject, setSubject] = useState(initial?.subject || '')
  const [text, setText] = useState(initial?.text || '')
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const send = async () => {
    setBusy(true)
    setErr('')
    try {
      const out = await mailApi.compose({ account_id: accountId, to, cc, subject, text, freight_quote_id: initial?.freight_quote_id, shop_order_id: initial?.shop_order_id }, files)
      qc.invalidateQueries({ queryKey: ['admin', 'mail'] })
      onSent(out.thread_id)
    } catch (e) {
      setErr(mailError(e, "The email wasn't sent."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#14202E]/40 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="compose-title" onClick={onClose}>
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-[#EEF0F5] px-5 py-3">
          <h2 id="compose-title" className="font-bold text-[#14202E]">New email</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 hover:bg-[#F1F3F7]"><X size={18} /></button>
        </div>
        <div className="space-y-3 overflow-y-auto px-5 py-4">
          {usable.length === 0 ? <p className="text-sm text-[#B42318]">Connect a mailbox first.</p> : null}
          <label className="block text-sm font-semibold text-[#14202E]">From
            <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className={`${AINPUT} mt-1`}>
              {usable.map((a) => <option key={a.id} value={a.id}>{a.display_name} &lt;{a.address}&gt;</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold text-[#14202E]">To
            <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="name@company.com, another@company.com" className={`${AINPUT} mt-1`} />
          </label>
          <label className="block text-sm font-semibold text-[#14202E]">Cc
            <input value={cc} onChange={(e) => setCc(e.target.value)} className={`${AINPUT} mt-1`} />
          </label>
          <label className="block text-sm font-semibold text-[#14202E]">Subject
            <input value={subject} onChange={(e) => setSubject(e.target.value)} className={`${AINPUT} mt-1`} />
          </label>
          <label className="block text-sm font-semibold text-[#14202E]">Message
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={10} className="mt-1 w-full rounded-lg border border-[#DDE0EA] p-3 text-sm outline-none focus:border-[#3D47F2] focus:ring-2 focus:ring-[#3D47F2]/20" />
          </label>
          <FilePicker files={files} onChange={setFiles} />
          {err ? <p className="rounded-lg bg-[#FDECEA] px-3 py-2 text-sm text-[#B42318]" role="alert">{err}</p> : null}
        </div>
        <div className="flex justify-end gap-2 border-t border-[#EEF0F5] px-5 py-3">
          <button type="button" onClick={onClose} className={ABTN_OUTLINE}>Cancel</button>
          <button type="button" onClick={send} disabled={busy || !accountId || !to.trim() || !subject.trim() || !text.trim()} className={ABTN}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Send
          </button>
        </div>
      </div>
    </div>
  )
}

/** Emails filed under one record (a freight quote or a Shop & Ship order), for its admin page. */
export function RecordMailPanel({ freightQuoteId, shopOrderId, customerEmail, subject }: { freightQuoteId?: string; shopOrderId?: string; customerEmail?: string; subject?: string }) {
  const [composing, setComposing] = useState(false)
  const accounts = useQuery({ queryKey: ['admin', 'mail', 'accounts'], queryFn: mailApi.accounts, staleTime: 60_000, retry: false })
  const threads = useQuery({
    queryKey: ['admin', 'mail', 'record', freightQuoteId, shopOrderId],
    queryFn: () => mailApi.threads({ freight_quote_id: freightQuoteId, shop_order_id: shopOrderId }),
    retry: false,
  })
  if (accounts.isError) return null // no mail access for this role
  const list = threads.data?.threads ?? []
  const agentReplies = list.filter((t) => t.agent)
  const others = list.filter((t) => !t.agent)
  const row = (t: (typeof list)[number]) => (
    <li key={t.id}>
      <Link href={`/admin/email?thread=${t.id}`} className="flex items-start gap-3 rounded-xl px-3 py-2.5 hover:bg-[#F8F9FC]">
        {t.is_unread ? <span className="mt-1.5 h-2 w-2 flex-none rounded-full bg-[#3D47F2]" aria-label="Unread" /> : <span className="mt-1.5 h-2 w-2 flex-none" />}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-[#14202E]">{t.agent?.company || t.participants[0] || t.subject}</span>
          <span className="block truncate text-xs text-[#5B6675]">{t.snippet || t.subject}</span>
        </span>
        <span className="flex-none text-xs text-[#5B6675]">{t.message_count} · {new Date(t.last_message_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
      </Link>
    </li>
  )
  return (
    <section className="rounded-2xl border border-[#E6E8EE] bg-white p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="font-bold text-[#14202E]">Emails</h2>
        {accounts.data?.accounts.length ? <button type="button" onClick={() => setComposing(true)} className={ABTN_OUTLINE}>{customerEmail ? 'Email customer' : 'New email'}</button> : null}
      </div>
      {threads.isLoading ? <p className="text-sm text-[#5B6675]">Loading…</p> : null}
      {!threads.isLoading && !list.length ? (
        <p className="text-sm text-[#5B6675]">{accounts.data?.accounts.length ? 'No emails filed under this yet. Agent replies to RFQs sent from here appear automatically.' : 'Connect info@ in Email settings to see and send emails here.'}</p>
      ) : null}
      {agentReplies.length ? (
        <>
          <p className="mt-2 px-3 text-[11px] font-bold uppercase tracking-wider text-[#5B6675]">Agent rates by email</p>
          <ul>{agentReplies.map(row)}</ul>
        </>
      ) : null}
      {others.length ? (
        <>
          {agentReplies.length ? <p className="mt-2 px-3 text-[11px] font-bold uppercase tracking-wider text-[#5B6675]">Other emails</p> : null}
          <ul>{others.map(row)}</ul>
        </>
      ) : null}
      {composing && accounts.data ? (
        <ComposeDialog
          accounts={accounts.data.accounts}
          initial={{ to: customerEmail, subject, freight_quote_id: freightQuoteId, shop_order_id: shopOrderId }}
          onClose={() => setComposing(false)}
          onSent={() => { setComposing(false); threads.refetch() }}
        />
      ) : null}
    </section>
  )
}
