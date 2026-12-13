'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Mail, Bell, Plus } from 'lucide-react'
import { ABTN, ABTN_OUTLINE, ACARD, AINPUT, AdminTitle, Notice, Segmented, Stat } from '@/components/admin/ui'
import { StatusPill, longDate, naira } from '@/components/dashboard/ui'
import {
  listBroadcasts, previewBroadcast, sendTestBroadcast, createBroadcast,
  listPromoCodes, savePromoCode,
  type BroadcastAudience, type BroadcastInput, type PromoCode,
} from '@/lib/api/admin-round2-api'
import { apiErrorMessage } from '@/lib/api/dashboard-api'

const AUDIENCE: Record<BroadcastAudience, { label: string; note: string }> = {
  MARKETING: { label: 'Said yes to offers', note: 'Customers who turned on news and offers. Use this for promotions.' },
  RECENT_SHIPPERS: { label: 'Shipped in last 90 days', note: 'Service news for active customers, like holiday cut-off dates.' },
  ALL_CUSTOMERS: { label: 'All verified customers', note: 'Service messages only (outages, policy changes). Not for promotions.' },
  EMAIL_LIST: { label: 'Paste a list', note: 'Only emails that belong to Alcott customers get it.' },
}

const EMPTY: BroadcastInput = { subject: '', body: '', audience: 'MARKETING', email_list: '', link_url: '', link_label: '', send_email: true, send_push: true }

function Compose({ onDone }: { onDone: (m: string) => void }) {
  const qc = useQueryClient()
  const [form, setForm] = useState<BroadcastInput>(EMPTY)
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')
  const set = <K extends keyof BroadcastInput>(k: K, v: BroadcastInput[K]) => { setForm((f) => ({ ...f, [k]: v })); setConfirm(false) }

  const preview = useQuery({
    queryKey: ['admin', 'broadcast-preview', form.audience, form.audience === 'EMAIL_LIST' ? form.email_list : ''],
    queryFn: () => previewBroadcast({ audience: form.audience, email_list: form.email_list }),
  })
  const test = useMutation({ mutationFn: () => sendTestBroadcast(form), onSuccess: (m) => { setError(''); onDone(m) }, onError: (e) => setError(apiErrorMessage(e)) })
  const send = useMutation({
    mutationFn: (sendNow: boolean) => createBroadcast({ ...form, send_now: sendNow }),
    onSuccess: (_b, sendNow) => {
      setError('')
      setForm(EMPTY)
      setConfirm(false)
      qc.invalidateQueries({ queryKey: ['admin', 'broadcasts'] })
      onDone(sendNow ? 'Sending now. Large lists take a few minutes; the count updates below.' : 'Saved as a draft.')
    },
    onError: (e) => setError(apiErrorMessage(e)),
  })
  const ready = form.subject.trim().length >= 3 && form.body.trim().length >= 10 && (form.send_email || form.send_push)

  return (
    <div className={`${ACARD} p-5`}>
      <h2 className="mb-4 font-bold text-[#14202E]">New message</h2>
      {error && <Notice kind="error">{error}</Notice>}
      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="space-y-3">
          <label className="block text-sm font-semibold text-[#14202E]">Subject
            <input className={`${AINPUT} mt-1`} value={form.subject} maxLength={150} onChange={(e) => set('subject', e.target.value)} placeholder="e.g. Christmas cut-off dates for UK and US" />
          </label>
          <label className="block text-sm font-semibold text-[#14202E]">Message
            <textarea className={`${AINPUT} mt-1 h-44 py-2`} value={form.body} maxLength={5000} onChange={(e) => set('body', e.target.value)} placeholder="Plain text. Leave a blank line between paragraphs." />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-[#14202E]">Button link (optional)
              <input className={`${AINPUT} mt-1`} value={form.link_url} onChange={(e) => set('link_url', e.target.value)} placeholder="/shipment/new or https://…" />
            </label>
            <label className="block text-sm font-semibold text-[#14202E]">Button text
              <input className={`${AINPUT} mt-1`} value={form.link_label} maxLength={40} onChange={(e) => set('link_label', e.target.value)} placeholder="Book a shipment" />
            </label>
          </div>
        </div>
        <div className="space-y-3">
          <p className="text-sm font-semibold text-[#14202E]">Who gets it</p>
          {(Object.keys(AUDIENCE) as BroadcastAudience[]).map((a) => (
            <label key={a} className={`flex cursor-pointer gap-2 rounded-xl border p-3 text-sm ${form.audience === a ? 'border-[#3D47F2] bg-[#F5F6FF]' : 'border-[#E6E8EE]'}`}>
              <input type="radio" name="audience" checked={form.audience === a} onChange={() => set('audience', a)} className="mt-0.5" />
              <span><b className="text-[#14202E]">{AUDIENCE[a].label}</b><br /><span className="text-xs text-[#5B6675]">{AUDIENCE[a].note}</span></span>
            </label>
          ))}
          {form.audience === 'EMAIL_LIST' && (
            <textarea className={`${AINPUT} h-24 py-2`} value={form.email_list} onChange={(e) => set('email_list', e.target.value)} placeholder="One email per line, or separated by commas" />
          )}
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.send_email} onChange={(e) => set('send_email', e.target.checked)} /><Mail className="h-4 w-4" /> Email</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.send_push} onChange={(e) => set('send_push', e.target.checked)} /><Bell className="h-4 w-4" /> In-app &amp; push</label>
          </div>
          <p className="rounded-xl bg-[#F1F3F7] p-3 text-sm text-[#14202E]">
            {preview.isLoading ? 'Counting…' : preview.data ? <><b>{preview.data.recipients.toLocaleString()}</b> customer{preview.data.recipients === 1 ? '' : 's'}{preview.data.capped ? ' (capped at 5,000)' : ''}</> : '—'}
          </p>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#E6E8EE] pt-4">
        <button type="button" className={ABTN_OUTLINE} disabled={!ready || test.isPending} onClick={() => test.mutate()}>{test.isPending ? 'Sending…' : 'Email me a test'}</button>
        <button type="button" className={ABTN_OUTLINE} disabled={!ready || send.isPending} onClick={() => send.mutate(false)}>Save draft</button>
        {!confirm ? (
          <button type="button" className={ABTN} disabled={!ready || !preview.data?.recipients} onClick={() => setConfirm(true)}>Send…</button>
        ) : (
          <span className="flex flex-wrap items-center gap-2 rounded-full bg-[#FFF6EE] py-1 pl-4 pr-1 text-sm text-[#B4470C]">
            Send to {preview.data?.recipients.toLocaleString()} customers now? This can&apos;t be undone.
            <button type="button" className={ABTN} disabled={send.isPending} onClick={() => send.mutate(true)}>{send.isPending ? 'Starting…' : 'Yes, send'}</button>
            <button type="button" className="px-3 text-sm font-semibold text-[#5B6675]" onClick={() => setConfirm(false)}>Cancel</button>
          </span>
        )}
      </div>
    </div>
  )
}

function Messages() {
  const [note, setNote] = useState('')
  const list = useQuery({ queryKey: ['admin', 'broadcasts'], queryFn: listBroadcasts, refetchInterval: (q) => (q.state.data?.some((b) => b.status === 'SENDING') ? 5000 : false) })
  return (
    <div className="space-y-6">
      {note && <Notice kind="ok">{note}</Notice>}
      <Compose onDone={setNote} />
      <div className={`${ACARD} overflow-x-auto`}>
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-left text-xs uppercase text-[#5B6675]"><tr><th className="p-3">Message</th><th className="p-3">Audience</th><th className="p-3">Status</th><th className="p-3">Reached</th><th className="p-3">Date</th></tr></thead>
          <tbody>
            {list.data?.map((b) => (
              <tr key={b.id} className="border-t border-[#E6E8EE]">
                <td className="p-3"><b className="text-[#14202E]">{b.subject}</b><p className="line-clamp-1 text-xs text-[#5B6675]">{b.body}</p></td>
                <td className="p-3 text-[#5B6675]">{AUDIENCE[b.audience].label}</td>
                <td className="p-3"><StatusPill tone={b.status === 'SENT' ? 'green' : b.status === 'FAILED' ? 'red' : b.status === 'SENDING' ? 'orange' : 'grey'}>{b.status === 'DRAFT' ? 'Draft' : b.status === 'SENDING' ? 'Sending' : b.status === 'SENT' ? 'Sent' : 'Failed'}</StatusPill></td>
                <td className="p-3">{b.status === 'DRAFT' ? '—' : `${b.sent.toLocaleString()} / ${b.recipients.toLocaleString()}${b.failed ? ` · ${b.failed} failed` : ''}`}</td>
                <td className="p-3 text-[#5B6675]">{longDate(b.sent_at ?? b.created_at)}</td>
              </tr>
            ))}
            {list.data?.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-[#5B6675]">No messages yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}

type PromoForm = { code: string; description: string; type: 'PERCENT' | 'FIXED'; value: string; max_discount: string; min_order: string; starts_at: string; ends_at: string; max_uses: string; per_user_limit: string; first_order_only: boolean; is_active: boolean }
const toForm = (p?: PromoCode): PromoForm => ({
  code: p?.code ?? '', description: p?.description ?? '', type: p?.type ?? 'PERCENT', value: p ? String(p.value) : '',
  max_discount: p?.max_discount != null ? String(p.max_discount) : '', min_order: p?.min_order != null ? String(p.min_order) : '',
  starts_at: p?.starts_at ? p.starts_at.slice(0, 10) : '', ends_at: p?.ends_at ? p.ends_at.slice(0, 10) : '',
  max_uses: p?.max_uses != null ? String(p.max_uses) : '', per_user_limit: String(p?.per_user_limit ?? 1),
  first_order_only: p?.first_order_only ?? false, is_active: p?.is_active ?? true,
})

function PromoEditor({ promo, onClose }: { promo: PromoCode | null; onClose: (m?: string) => void }) {
  const qc = useQueryClient()
  const [f, setF] = useState<PromoForm>(toForm(promo ?? undefined))
  const [error, setError] = useState('')
  useEffect(() => setF(toForm(promo ?? undefined)), [promo])
  const set = <K extends keyof PromoForm>(k: K, v: PromoForm[K]) => setF((x) => ({ ...x, [k]: v }))
  const save = useMutation({
    mutationFn: () => savePromoCode(promo?.id ?? null, {
      code: f.code, description: f.description, type: f.type, value: Number(f.value),
      max_discount: f.type === 'PERCENT' ? f.max_discount || null : null, min_order: f.min_order || null,
      // Lagos dates: a code starts at 00:00 and ends at 23:59 on the chosen days.
      starts_at: f.starts_at ? `${f.starts_at}T00:00:00+01:00` : null, ends_at: f.ends_at ? `${f.ends_at}T23:59:59+01:00` : null,
      max_uses: f.max_uses || null, per_user_limit: Number(f.per_user_limit || 1), first_order_only: f.first_order_only, is_active: f.is_active,
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'promo-codes'] }); onClose(promo ? 'Promo code updated.' : 'Promo code created.') },
    onError: (e) => setError(apiErrorMessage(e)),
  })
  const field = (label: string, el: ReactNode) => <label className="block text-sm font-semibold text-[#14202E]">{label}<div className="mt-1">{el}</div></label>
  return (
    <div className={`${ACARD} p-5`}>
      <h2 className="mb-4 font-bold text-[#14202E]">{promo ? `Edit ${promo.code}` : 'New promo code'}</h2>
      {error && <Notice kind="error">{error}</Notice>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {field('Code', <input className={AINPUT} value={f.code} disabled={Boolean(promo?.uses)} onChange={(e) => set('code', e.target.value.toUpperCase())} placeholder="XMAS26" />)}
        {field('Type', <select className={AINPUT} value={f.type} onChange={(e) => set('type', e.target.value as PromoForm['type'])}><option value="PERCENT">Percent off</option><option value="FIXED">Naira off</option></select>)}
        {field(f.type === 'PERCENT' ? 'Percent' : 'Amount (₦)', <input className={AINPUT} type="number" min={0} value={f.value} onChange={(e) => set('value', e.target.value)} />)}
        {f.type === 'PERCENT' && field('Max discount (₦, optional)', <input className={AINPUT} type="number" min={0} value={f.max_discount} onChange={(e) => set('max_discount', e.target.value)} />)}
        {field('Minimum shipping price (₦)', <input className={AINPUT} type="number" min={0} value={f.min_order} onChange={(e) => set('min_order', e.target.value)} />)}
        {field('Starts', <input className={AINPUT} type="date" value={f.starts_at} onChange={(e) => set('starts_at', e.target.value)} />)}
        {field('Ends', <input className={AINPUT} type="date" value={f.ends_at} onChange={(e) => set('ends_at', e.target.value)} />)}
        {field('Total uses (optional)', <input className={AINPUT} type="number" min={1} value={f.max_uses} onChange={(e) => set('max_uses', e.target.value)} />)}
        {field('Uses per customer', <input className={AINPUT} type="number" min={1} value={f.per_user_limit} onChange={(e) => set('per_user_limit', e.target.value)} />)}
        <div className="sm:col-span-2">{field('Note (shown to the customer)', <input className={AINPUT} value={f.description} maxLength={300} onChange={(e) => set('description', e.target.value)} placeholder="10% off your Christmas shipment" />)}</div>
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.first_order_only} onChange={(e) => set('first_order_only', e.target.checked)} /> First shipment only</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.is_active} onChange={(e) => set('is_active', e.target.checked)} /> Active</label>
      </div>
      <p className="mt-3 text-xs text-[#5B6675]">The discount comes off the shipping price only, never insurance. Uses count when a shipment is paid.</p>
      <div className="mt-4 flex gap-2">
        <button type="button" className={ABTN} disabled={save.isPending || !f.code || !f.value} onClick={() => save.mutate()}>{save.isPending ? 'Saving…' : 'Save'}</button>
        <button type="button" className={ABTN_OUTLINE} onClick={() => onClose()}>Cancel</button>
      </div>
    </div>
  )
}

const promoValue = (p: PromoCode) => (p.type === 'PERCENT' ? `${p.value}% off${p.max_discount ? `, up to ${naira(p.max_discount)}` : ''}` : `${naira(p.value)} off`)
const promoState = (p: PromoCode): ['green' | 'grey' | 'orange', string] => {
  const now = Date.now()
  if (!p.is_active) return ['grey', 'Paused']
  if (p.ends_at && new Date(p.ends_at).getTime() < now) return ['grey', 'Ended']
  if (p.starts_at && new Date(p.starts_at).getTime() > now) return ['orange', 'Scheduled']
  if (p.max_uses && p.uses >= p.max_uses) return ['grey', 'Used up']
  return ['green', 'Live']
}

function Promos() {
  const [editing, setEditing] = useState<PromoCode | null | 'new'>(null)
  const [note, setNote] = useState('')
  const list = useQuery({ queryKey: ['admin', 'promo-codes'], queryFn: listPromoCodes })
  const live = list.data?.filter((p) => promoState(p)[1] === 'Live').length ?? 0
  const uses = list.data?.reduce((n, p) => n + p.uses, 0) ?? 0
  const given = list.data?.reduce((n, p) => n + p.total_discount, 0) ?? 0
  return (
    <div className="space-y-6">
      {note && <Notice kind="ok">{note}</Notice>}
      {list.isError && <Notice kind="error">{apiErrorMessage(list.error)} Promo codes need pricing access.</Notice>}
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Live codes" value={live} />
        <Stat label="Paid shipments with a code" value={uses.toLocaleString()} />
        <Stat label="Discounts given" value={naira(given)} />
      </div>
      {editing ? (
        <PromoEditor promo={editing === 'new' ? null : editing} onClose={(m) => { setEditing(null); if (m) setNote(m) }} />
      ) : (
        <button type="button" className={ABTN} onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> New promo code</button>
      )}
      <div className={`${ACARD} overflow-x-auto`}>
        <table className="w-full min-w-[720px] text-sm">
          <thead className="text-left text-xs uppercase text-[#5B6675]"><tr><th className="p-3">Code</th><th className="p-3">Discount</th><th className="p-3">Dates</th><th className="p-3">Used</th><th className="p-3">Revenue</th><th className="p-3">Status</th><th /></tr></thead>
          <tbody>
            {list.data?.map((p) => {
              const [tone, label] = promoState(p)
              return (
                <tr key={p.id} className="border-t border-[#E6E8EE]">
                  <td className="p-3"><b className="font-mono text-[#14202E]">{p.code}</b>{p.first_order_only && <p className="text-xs text-[#5B6675]">First shipment only</p>}</td>
                  <td className="p-3">{promoValue(p)}{p.min_order ? <p className="text-xs text-[#5B6675]">Min {naira(p.min_order)}</p> : null}</td>
                  <td className="p-3 text-[#5B6675]">{p.starts_at ? longDate(p.starts_at) : 'Now'} – {p.ends_at ? longDate(p.ends_at) : 'no end'}</td>
                  <td className="p-3">{p.uses.toLocaleString()}{p.max_uses ? ` / ${p.max_uses.toLocaleString()}` : ''}</td>
                  <td className="p-3">{naira(p.revenue)}<p className="text-xs text-[#5B6675]">−{naira(p.total_discount)} given</p></td>
                  <td className="p-3"><StatusPill tone={tone}>{label}</StatusPill></td>
                  <td className="p-3 text-right"><button type="button" className="text-sm font-semibold text-[#3D47F2]" onClick={() => setEditing(p)}>Edit</button></td>
                </tr>
              )
            })}
            {list.data?.length === 0 && <tr><td colSpan={7} className="p-6 text-center text-[#5B6675]">No promo codes yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function AdminMessagesPage() {
  const [tab, setTab] = useState<'messages' | 'promos'>('messages')
  return (
    <div className="p-4 lg:p-8">
      <AdminTitle title="Messages & promos" subtitle="Email and notify customers, and run promo codes for the booking flow." />
      <div className="mb-6"><Segmented value={tab} onChange={setTab} options={[['messages', 'Customer messages'], ['promos', 'Promo codes']]} /></div>
      {tab === 'messages' ? <Messages /> : <Promos />}
    </div>
  )
}
