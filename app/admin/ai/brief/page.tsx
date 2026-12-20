'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, Mail, MessageCircle, RefreshCw, Send, Sparkles } from 'lucide-react'
import { ACARD, ABTN, ABTN_OUTLINE, AINPUT, Notice } from '@/components/admin/ui'
import { ClaudeChip } from '@/components/admin/ClaudeChip'
import { aiApi, aiError, type Brief } from '@/lib/api/ai-api'

const TONE: Record<string, string> = {
  needs_you: 'bg-[#FDECEA] text-[#B42318]',
  money: 'bg-[#FFF1E6] text-[#B4470C]',
  operations: 'bg-[#EEF0FF] text-[#3D47F2]',
  good_news: 'bg-[#E6F4EC] text-[#1E7A43]',
}

const briefText = (b: Brief) => [
  `Alcott daily brief · ${b.day}`,
  '',
  b.content.headline,
  ...b.content.sections.filter((s) => s.items.length).flatMap((s) => ['', `*${s.title}*`, ...s.items.map((i) => `• ${i}`)]),
].join('\n')

export default function DailyBriefPage() {
  const qc = useQueryClient()
  const [day, setDay] = useState<string | undefined>(undefined)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const data = useQuery({ queryKey: ['admin', 'ai', 'brief', day ?? 'today'], queryFn: () => aiApi.brief(day) })
  const b = data.data?.brief
  const isToday = !day || day === data.data?.days[0]
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'ai', 'brief'] })

  const write = useMutation({ mutationFn: aiApi.writeBrief, onSuccess: () => { setDay(undefined); refresh(); setNotice({ kind: 'ok', text: 'Brief written from the latest numbers.' }) }, onError: (e) => setNotice({ kind: 'error', text: aiError(e) }) })
  const email = useMutation({ mutationFn: aiApi.emailBrief, onSuccess: (r) => { refresh(); setNotice({ kind: 'ok', text: `Emailed to ${r.sent_to.join(', ')}.` }) }, onError: (e) => setNotice({ kind: 'error', text: aiError(e) }) })
  const when = b ? new Date(b.created_at).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Lagos' }) : ''
  const dateLabel = (d: string) => new Date(`${d}T12:00:00+01:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <div className="p-4 lg:p-6">
      <div className="mb-5 flex flex-col justify-between gap-3.5 lg:flex-row lg:items-start">
        <div>
          <h1 className="flex items-center gap-2.5 text-[26px] font-bold tracking-[-0.4px] text-[#14202E]">Daily brief <ClaudeChip /></h1>
          <p className="mt-1 text-sm text-[#5B6675]">{b ? `${dateLabel(b.day)} · written by Claude at ${when} from orders, RFQs, payments and the hub` : 'Written by Claude each morning from orders, RFQs, payments and the hub'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(data.data?.days.length ?? 0) > 1 && (
            <select aria-label="Day" value={day ?? data.data?.days[0] ?? ''} onChange={(e) => setDay(e.target.value)} className={`${AINPUT.replace('w-full ', '')} w-auto`}>
              {data.data?.days.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          )}
          {isToday && <button type="button" className={ABTN_OUTLINE} disabled={write.isPending || !data.data?.has_key} onClick={() => write.mutate()}>{write.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} {b ? 'Rewrite now' : 'Write today\'s brief'}</button>}
          {b && isToday && <button type="button" className={ABTN_OUTLINE} disabled={email.isPending} onClick={() => email.mutate()}>{email.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Email it to the team</button>}
          {b && <a className={ABTN_OUTLINE} href={`https://wa.me/?text=${encodeURIComponent(briefText(b))}`} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" /> Send on WhatsApp</a>}
        </div>
      </div>
      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}
      {data.data && !data.data.enabled && (
        <p className="mb-5 rounded-2xl border border-[#F5D0B5] bg-[#FFF7F0] p-4 text-sm text-[#475467]">
          {data.data.has_key ? 'The daily brief is not scheduled.' : 'Claude is not set up: add ANTHROPIC_API_KEY on Render.'} Switch it on and choose who gets it in <Link href="/admin/ai/settings" className="font-semibold text-[#3D47F2]">AI settings</Link>. You can still write one here.
        </p>
      )}

      {data.isLoading ? <Loader2 className="h-5 w-5 animate-spin text-[#5B6675]" /> : data.isError ? <Notice kind="error">{aiError(data.error)}</Notice> : !b ? (
        <section className={`${ACARD} p-8 text-center text-sm text-[#5B6675]`}>No brief for {day ? day : 'today'} yet.{data.data?.enabled ? ` It's written at ${data.data.brief_hour}:00.` : ''}</section>
      ) : (
        <>
          <section className="flex gap-4 rounded-2xl bg-gradient-to-br from-[#3D47F2] to-[#2A33D6] p-6 text-white">
            <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-white/15"><Sparkles className="h-5 w-5" /></span>
            <p className="text-[18px] leading-relaxed">{b.content.headline}</p>
          </section>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            {b.content.sections.map((s) => (
              <section key={s.key} className={`${ACARD} overflow-hidden`}>
                <h2 className={`px-5 py-3.5 text-[15px] font-semibold ${TONE[s.key] ?? 'bg-[#F1F3F7] text-[#14202E]'}`}>{s.title}</h2>
                <ul className="list-disc space-y-2 py-4 pl-10 pr-5 text-[15px] text-[#14202E]">
                  {s.items.length ? s.items.map((i, n) => <li key={n}>{i}</li>) : <li className="list-none text-[#5B6675]">Nothing today.</li>}
                </ul>
              </section>
            ))}
          </div>
          {b.emailed_at && <p className="mt-3 text-xs text-[#5B6675]">Emailed {new Date(b.emailed_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}.</p>}
        </>
      )}
      <Ask />
      <p className="mt-3 text-xs text-[#5B6675]">Claude writes from the admin&apos;s own numbers. Check anything before you act on it.</p>
    </div>
  )
}

function Ask() {
  const [q, setQ] = useState('')
  const ask = useMutation({ mutationFn: () => aiApi.ask(q) })
  return (
    <section className={`${ACARD} mt-5 p-5`}>
      <form className="flex gap-2.5" onSubmit={(e) => { e.preventDefault(); if (q.trim()) ask.mutate() }}>
        <input aria-label="Ask a follow-up" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask a follow-up, e.g. Which agents haven't replied to AL3235?" className={AINPUT} />
        <button type="submit" className={ABTN} disabled={ask.isPending || !q.trim()}>{ask.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Ask</button>
      </form>
      {ask.isError && <p className="mt-3 text-sm text-[#B42318]">{aiError(ask.error)}</p>}
      {ask.data && <p className="mt-4 whitespace-pre-line rounded-xl bg-[#F7F8FB] p-4 text-[15px] leading-relaxed text-[#14202E]">{ask.data.answer}</p>}
    </section>
  )
}
