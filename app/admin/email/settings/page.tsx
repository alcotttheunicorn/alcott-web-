'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, ArrowLeft, CheckCircle2, Loader2, Mail, Trash2 } from 'lucide-react'
import { ABTN, ABTN_OUTLINE, ACARD, AINPUT, Notice } from '@/components/admin/ui'
import { useProfile } from '@/hooks/use-profile'
import { mailApi, mailError, type MailAccount, type MailKind, type MailProvider } from '@/lib/api/mail-api'

const HELP: Record<MailProvider, { title: string; steps: string[] }> = {
  ZOHO: {
    title: 'Zoho Mail (@alcott.com.ng)',
    steps: [
      'Sign in to mail.zoho.com as the mailbox owner.',
      'Settings → Mail Accounts → IMAP Access: turn IMAP on.',
      'accounts.zoho.com → Security → App Passwords: generate one named "Alcott admin".',
      'Paste that app password below (not the normal password). The Zoho admin can also allow IMAP for every user in the Zoho Mail admin console.',
    ],
  },
  GMAIL: {
    title: 'Gmail (alcottlogisticsinfo@gmail.com)',
    steps: [
      'Sign in to myaccount.google.com as the Gmail account.',
      'Security → 2-Step Verification must be on.',
      'Search "App passwords", create one named "Alcott admin" and copy the 16 letters.',
      'Paste that app password below. IMAP is on for Gmail by default.',
    ],
  },
  OTHER: { title: 'Another provider', steps: ['Ask your provider for the IMAP and SMTP servers and create an app password if they offer one.'] },
}

function AccountCard({ a, canManage }: { a: MailAccount; canManage: boolean }) {
  const qc = useQueryClient()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const act = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true)
    setMsg(null)
    try { await fn(); setMsg({ kind: 'ok', text: ok }); setPassword(''); qc.invalidateQueries({ queryKey: ['admin', 'mail'] }) } catch (e) { setMsg({ kind: 'error', text: mailError(e) }) } finally { setBusy(false) }
  }
  return (
    <li className={`${ACARD} p-4`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-bold text-[#14202E]">{a.address}</p>
          <p className="text-sm text-[#5B6675]">
            {a.kind === 'SHARED' ? 'Shared with the team' : 'Only you'} · {a.provider === 'ZOHO' ? 'Zoho' : a.provider === 'GMAIL' ? 'Gmail' : a.imap_host} · sends as “{a.display_name}”
          </p>
          <p className="mt-1 flex items-center gap-1 text-xs">
            {a.last_error ? (
              <span className="flex items-center gap-1 text-[#B42318]"><AlertTriangle size={13} aria-hidden="true" /> {a.last_error}</span>
            ) : a.last_synced_at ? (
              <span className="flex items-center gap-1 text-[#1E7A43]"><CheckCircle2 size={13} aria-hidden="true" /> Last checked {new Date(a.last_synced_at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
            ) : (
              <span className="text-[#5B6675]">Bringing in mail…</span>
            )}
          </p>
        </div>
        {canManage ? (
          <button type="button" disabled={busy} onClick={() => { if (window.confirm(`Disconnect ${a.address}? Its emails are removed from admin. Nothing is deleted in the mailbox itself.`)) act(() => mailApi.disconnect(a.id), 'Disconnected') }} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-semibold text-[#B42318] hover:bg-[#FDECEA]">
            <Trash2 size={15} aria-hidden="true" /> Disconnect
          </button>
        ) : null}
      </div>
      {canManage ? (
        <form onSubmit={(e) => { e.preventDefault(); if (password) act(() => mailApi.updateAccount(a.id, { password }), 'New app password saved') }} className="mt-3 flex flex-wrap gap-2">
          <label htmlFor={`pw-${a.id}`} className="sr-only">New app password for {a.address}</label>
          <input id={`pw-${a.id}`} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New app password (if it changed)" className={`${AINPUT} max-w-xs`} />
          <button type="submit" disabled={busy || !password} className={ABTN_OUTLINE}>{busy ? <Loader2 size={15} className="animate-spin" /> : null} Update</button>
        </form>
      ) : null}
      {msg ? <p className={`mt-2 text-sm ${msg.kind === 'ok' ? 'text-[#1E7A43]' : 'text-[#B42318]'}`} role={msg.kind === 'error' ? 'alert' : 'status'}>{msg.text}</p> : null}
    </li>
  )
}

export default function MailboxSettingsPage() {
  const qc = useQueryClient()
  const { profile } = useProfile()
  const { data, isLoading, isError, error } = useQuery({ queryKey: ['admin', 'mail', 'accounts'], queryFn: mailApi.accounts })
  const [provider, setProvider] = useState<MailProvider>('ZOHO')
  const [kind, setKind] = useState<MailKind>('SHARED')
  const [address, setAddress] = useState('')
  const [name, setName] = useState('Alcott Logistics')
  const [password, setPassword] = useState('')
  const [days, setDays] = useState('30')
  const [hosts, setHosts] = useState({ imap_host: '', smtp_host: '' })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  const canShared = Boolean(data?.can_add_shared)
  const hasPersonal = Boolean(data?.accounts.some((a) => a.kind === 'PERSONAL' && a.owner_id === profile?.id))
  const effectiveKind: MailKind = canShared ? kind : 'PERSONAL'

  const connect = async () => {
    setBusy(true)
    setMsg(null)
    try {
      await mailApi.connect({ address, display_name: name, kind: effectiveKind, provider, password, sync_days: Number(days), ...(provider === 'OTHER' ? hosts : {}) })
      setMsg({ kind: 'ok', text: `${address} is connected. Mail from the last ${days} days is coming in now.` })
      setAddress('')
      setPassword('')
      qc.invalidateQueries({ queryKey: ['admin', 'mail'] })
    } catch (e) {
      setMsg({ kind: 'error', text: mailError(e, "Couldn't connect the mailbox.") })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl p-4 lg:p-6">
      <Link href="/admin/email" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-[#5B6675] hover:text-[#14202E]"><ArrowLeft size={15} /> Email</Link>
      <h1 className="text-2xl font-extrabold tracking-tight text-[#14202E]">Mailboxes</h1>
      <p className="mb-5 text-sm text-[#5B6675]">Shared mailboxes are open to everyone with email access. A personal mailbox is seen only by its owner. Passwords are stored encrypted and never shown again.</p>

      {isError ? <Notice kind="error">{mailError(error, "Couldn't load mailboxes.")}</Notice> : null}
      {data && !data.key_set ? (
        <Notice kind="error">The server needs a MAIL_SECRET_KEY before a mailbox can be connected: in Render → alcott-backend → Environment, add MAIL_SECRET_KEY and use Generate for its value, then save.</Notice>
      ) : null}

      {isLoading ? <p className="text-sm text-[#5B6675]">Loading…</p> : null}
      {data?.accounts.length ? (
        <ul className="mb-6 space-y-3">
          {data.accounts.map((a) => <AccountCard key={a.id} a={a} canManage={a.kind === 'SHARED' ? canShared : a.owner_id === profile?.id} />)}
        </ul>
      ) : null}

      {!(effectiveKind === 'PERSONAL' && hasPersonal) ? (
        <section className={`${ACARD} p-5`}>
          <h2 className="mb-4 flex items-center gap-2 font-bold text-[#14202E]"><Mail size={18} aria-hidden="true" /> Connect a mailbox</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-3">
              {canShared ? (
                <fieldset>
                  <legend className="text-sm font-semibold text-[#14202E]">Who sees it</legend>
                  <div className="mt-1 flex gap-2">
                    {(['SHARED', 'PERSONAL'] as MailKind[]).map((k) => (
                      <label key={k} className={`flex-1 cursor-pointer rounded-lg border px-3 py-2 text-sm ${kind === k ? 'border-[#3D47F2] bg-[#EEF0FF]' : 'border-[#DDE0EA]'}`}>
                        <input type="radio" name="kind" className="sr-only" checked={kind === k} onChange={() => { setKind(k); if (k === 'PERSONAL') setName(profile?.first_name ? `${profile.first_name} | Alcott` : 'Alcott Logistics') }} />
                        <span className="font-semibold">{k === 'SHARED' ? 'The team' : 'Only me'}</span>
                        <span className="block text-xs text-[#5B6675]">{k === 'SHARED' ? 'info@, the Gmail account' : 'My own @alcott.com.ng'}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : null}
              <label className="block text-sm font-semibold text-[#14202E]">Provider
                <select value={provider} onChange={(e) => setProvider(e.target.value as MailProvider)} className={`${AINPUT} mt-1`}>
                  <option value="ZOHO">Zoho Mail</option>
                  <option value="GMAIL">Gmail</option>
                  <option value="OTHER">Other</option>
                </select>
              </label>
              <label className="block text-sm font-semibold text-[#14202E]">Email address
                <input type="email" value={address} onChange={(e) => setAddress(e.target.value)} placeholder={provider === 'GMAIL' ? 'alcottlogisticsinfo@gmail.com' : 'info@alcott.com.ng'} className={`${AINPUT} mt-1`} />
              </label>
              <label className="block text-sm font-semibold text-[#14202E]">Name people see
                <input value={name} onChange={(e) => setName(e.target.value)} className={`${AINPUT} mt-1`} />
              </label>
              <label className="block text-sm font-semibold text-[#14202E]">App password
                <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${AINPUT} mt-1`} />
              </label>
              {provider === 'OTHER' ? (
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-sm font-semibold text-[#14202E]">IMAP server<input value={hosts.imap_host} onChange={(e) => setHosts({ ...hosts, imap_host: e.target.value })} className={`${AINPUT} mt-1`} /></label>
                  <label className="block text-sm font-semibold text-[#14202E]">SMTP server<input value={hosts.smtp_host} onChange={(e) => setHosts({ ...hosts, smtp_host: e.target.value })} className={`${AINPUT} mt-1`} /></label>
                </div>
              ) : null}
              <label className="block text-sm font-semibold text-[#14202E]">Bring in mail from the last
                <select value={days} onChange={(e) => setDays(e.target.value)} className={`${AINPUT} mt-1`}>
                  <option value="7">7 days</option>
                  <option value="30">30 days</option>
                  <option value="90">90 days</option>
                </select>
              </label>
              <button type="button" onClick={connect} disabled={busy || !address || !password || !data?.key_set} className={ABTN}>{busy ? <Loader2 size={16} className="animate-spin" /> : null} {busy ? 'Checking the login…' : 'Connect'}</button>
              {msg ? <p className={`text-sm ${msg.kind === 'ok' ? 'text-[#1E7A43]' : 'text-[#B42318]'}`} role={msg.kind === 'error' ? 'alert' : 'status'}>{msg.text}</p> : null}
            </div>
            <div className="rounded-xl bg-[#F8F9FC] p-4 text-sm">
              <p className="font-bold text-[#14202E]">{HELP[provider].title}: get an app password</p>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[#5B6675]">
                {HELP[provider].steps.map((s) => <li key={s}>{s}</li>)}
              </ol>
              <p className="mt-3 text-xs text-[#5B6675]">An app password only lets this system read and send mail. It can be removed from the provider at any time, which disconnects it here.</p>
            </div>
          </div>
        </section>
      ) : (
        <p className="text-sm text-[#5B6675]">Your personal mailbox is connected.</p>
      )}
    </div>
  )
}
