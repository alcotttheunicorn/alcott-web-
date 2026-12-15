'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { Bell, Bike, ChevronRight, Download, FileText, Headphones, Landmark, LogOut, MapPin } from 'lucide-react'
import { BottomNav, BTN, CARD, INPUT, Initials, Pill, dayOf } from '@/components/rider/ui'
import { useRider } from '@/components/rider/RiderProvider'
import { VEHICLE, riderApi, riderError, type RiderDoc } from '@/lib/rider/api'
import { enableRiderPush, needsInstallForPush, pushState } from '@/lib/rider/push'
import { GUARANTOR_FORM } from '@/components/rider/Application'

const DOCS: [string, string][] = [['LICENCE', "Rider's licence"], ['NIN', 'NIN slip or ID card'], ['VEHICLE_PAPERS', 'Vehicle papers'], ['GUARANTOR', 'Guarantor form'], ['INSURANCE', 'Insurance (optional)']]
const DOC_STATUS: Record<RiderDoc['status'], ['green' | 'orange' | 'red', string]> = { VERIFIED: ['green', 'Approved'], PENDING: ['orange', 'Checking'], REJECTED: ['red', 'Upload again'] }

type InstallEvent = Event & { prompt: () => Promise<void> }

function Section({ icon, title, sub, children, id }: { icon: ReactNode; title: string; sub?: ReactNode; children?: ReactNode; id?: string }) {
  return (
    <div id={id} className={`${CARD} p-4`}>
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#3D47F2]">{icon}</span>
        <div className="min-w-0 flex-1"><p className="font-bold">{title}</p>{sub && <p className="truncate text-[13px] text-[#5B6675]">{sub}</p>}</div>
      </div>
      {children && <div className="mt-3">{children}</div>}
    </div>
  )
}

export default function RiderProfile() {
  const { me, refreshMe, signOut, setToast, android, online, turnOnBackground } = useRider()
  const [docs, setDocs] = useState<RiderDoc[]>([])
  const [bank, setBank] = useState({ bank_name: '', account_number: '', account_name: '' })
  const [zone, setZone] = useState('')
  const [editBank, setEditBank] = useState(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [install, setInstall] = useState<InstallEvent | null>(null)
  const [standalone, setStandalone] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const [docType, setDocType] = useState('')
  const [push, setPush] = useState<'on' | 'off' | 'blocked' | 'unsupported' | 'loading'>('loading')

  useEffect(() => {
    riderApi.documents().then(setDocs).catch(() => undefined)
    pushState().then(setPush)
    const onPrompt = (e: Event) => { e.preventDefault(); setInstall(e as InstallEvent) }
    window.addEventListener('beforeinstallprompt', onPrompt)
    setStandalone(window.matchMedia('(display-mode: standalone)').matches)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  useEffect(() => {
    if (!me) return
    setBank({ bank_name: me.rider.bank_name || '', account_number: me.rider.account_number || '', account_name: me.rider.account_name || '' })
    setZone(me.rider.zone || '')
    if (!me.rider.account_number) setEditBank(true)
  }, [me])

  const save = async (what: 'bank' | 'zone') => {
    setBusy(what)
    setError('')
    try {
      await riderApi.updateMe(what === 'bank' ? bank : { zone })
      await refreshMe()
      setEditBank(false)
      setToast('Saved')
    } catch (e) {
      setError(riderError(e))
    } finally {
      setBusy('')
    }
  }

  const upload = async (file: File) => {
    setBusy('doc')
    setError('')
    try {
      const doc = await riderApi.uploadDocument(docType, file)
      setDocs([doc, ...docs])
      setToast('Uploaded. Alcott will check it.')
    } catch (e) {
      setError(riderError(e))
    } finally {
      setBusy('')
    }
  }

  const r = me?.rider
  const name = [r?.first_name, r?.last_name].filter(Boolean).join(' ')
  const latest = (type: string) => docs.find((d) => d.type === type)

  return (
    <div className="min-h-[100dvh] pb-20">
      <div className="relative overflow-hidden bg-[#3D47F2] px-5 pb-16 pt-[calc(24px+env(safe-area-inset-top))] text-white">
        <div className="absolute -right-10 -top-6 h-36 w-36 rounded-full bg-[#E5332A]" />
        <div className="relative flex items-center gap-3">
          <span className="rounded-full bg-white p-0.5">{r?.profile_pic_link ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={r.profile_pic_link} alt="" className="h-[52px] w-[52px] rounded-full object-cover" />
          ) : <Initials name={name || 'Rider'} size={52} />}</span>
          <div><p className="text-xl font-extrabold">{name || 'Rider'}</p><p className="text-[13px] text-white/85">{r?.zone ? `${r.zone} zone` : 'Alcott rider'}</p></div>
        </div>
      </div>
      <div className="relative z-10 -mt-10 space-y-3 px-4">
        <div className="grid grid-cols-3 gap-2">
          {[['Rating', me?.stats.rating != null ? `${me.stats.rating} ★` : 'New'], ['Acceptance', me?.stats.acceptance_rate != null ? `${me.stats.acceptance_rate}%` : '–'], ['Jobs', String(me?.stats.completed_jobs ?? 0)]].map(([l, v]) => (
            <div key={l} className={`${CARD} p-3 text-center`}><p className="text-[17px] font-bold">{v}</p><p className="text-[11px] text-[#7A8494]">{l}</p></div>
          ))}
        </div>
        {error && <p className="rounded-xl bg-[#FDECEC] px-3 py-2.5 text-sm text-[#C42820]">{error}</p>}

        {!standalone && (
          <Section icon={<Download className="h-5 w-5" />} title="Install the app" sub="Opens full screen, like a normal app">
            {install ? <button type="button" className={BTN} onClick={() => install.prompt().then(() => setInstall(null))}>Add to home screen</button>
              : <p className="text-[13px] text-[#5B6675]">Android (Chrome): tap ⋮ then “Install app”. iPhone (Safari): tap Share then “Add to Home Screen”.</p>}
          </Section>
        )}

        {android && (
          <Section icon={<MapPin className="h-5 w-5" />} title="Location when the app is closed" sub={online ? 'On while you are online. A notification shows while it runs.' : 'Turns on by itself when you go online'}>
            {online && <button type="button" className="text-sm font-semibold text-[#3D47F2]" onClick={() => { if (!turnOnBackground()) setError('Not ready yet. Go offline and online again.') }}>Turn it on again</button>}
          </Section>
        )}

        <Section icon={<Bike className="h-5 w-5" />} title="Vehicle" sub={`${r ? VEHICLE[r.vehicle_type] : ''}${r?.plate_number ? ` · ${r.plate_number}` : ''}`} />

        <Section icon={<FileText className="h-5 w-5" />} title="Documents" sub="Keep your papers up to date">
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = '' }} />
          <div className="divide-y divide-[#EEF0F4]">
            {DOCS.map(([type, label]) => {
              const d = latest(type)
              return (
                <div key={type} className="flex items-center gap-2 py-2.5">
                  <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{label}</p>{type === 'GUARANTOR' && <a href={GUARANTOR_FORM} download className="text-[12px] font-semibold text-[#3D47F2]">Download the form (PDF)</a>}{d?.note && d.status === 'REJECTED' && <p className="text-[12px] text-[#C42820]">{d.note}</p>}{d?.expires_at && <p className="text-[12px] text-[#7A8494]">Expires {dayOf(d.expires_at)}</p>}</div>
                  {d ? <Pill tone={DOC_STATUS[d.status][0]}>{DOC_STATUS[d.status][1]}</Pill> : <Pill tone="grey">Missing</Pill>}
                  <button type="button" disabled={busy === 'doc'} onClick={() => { setDocType(type); setTimeout(() => fileRef.current?.click(), 0) }} className="ml-1 text-sm font-semibold text-[#3D47F2]">{d ? 'Replace' : 'Upload'}</button>
                </div>
              )
            })}
          </div>
        </Section>

        <Section id="bank" icon={<Landmark className="h-5 w-5" />} title="Payout account" sub={r?.account_number && !editBank ? `${r.bank_name} ****${r.account_number.slice(-4)} · ${r.account_name}` : 'Where your withdrawals go'}>
          {editBank ? (
            <div className="space-y-2">
              <input className={INPUT} placeholder="Bank (e.g. GTBank)" value={bank.bank_name} onChange={(e) => setBank({ ...bank, bank_name: e.target.value })} />
              <input className={INPUT} placeholder="10-digit account number" inputMode="numeric" value={bank.account_number} onChange={(e) => setBank({ ...bank, account_number: e.target.value.replace(/\D/g, '').slice(0, 10) })} />
              <input className={INPUT} placeholder="Account name" value={bank.account_name} onChange={(e) => setBank({ ...bank, account_name: e.target.value })} />
              <p className="text-[12px] text-[#7A8494]">Use an account in your own name.</p>
              <button type="button" className={BTN} disabled={busy === 'bank' || bank.account_number.length !== 10 || !bank.bank_name || !bank.account_name} onClick={() => save('bank')}>Save account</button>
            </div>
          ) : <button type="button" className="text-sm font-semibold text-[#3D47F2]" onClick={() => setEditBank(true)}>Change account</button>}
        </Section>

        <Section icon={<MapPin className="h-5 w-5" />} title="Work zone" sub="Areas you usually ride in">
          <div className="flex gap-2">
            <input className={INPUT} value={zone} onChange={(e) => setZone(e.target.value)} placeholder="Yaba, Surulere, Ebute Metta" />
            <button type="button" className="shrink-0 rounded-xl bg-[#EEF0FF] px-4 text-sm font-bold text-[#3D47F2]" disabled={busy === 'zone'} onClick={() => save('zone')}>Save</button>
          </div>
        </Section>

        <Section icon={<Bell className="h-5 w-5" />} title="Phone notifications" sub={push === 'on' ? 'On: new requests reach you even when the app is closed' : 'Get new requests even when the app is closed'}>
          {push === 'off' && (needsInstallForPush()
            ? <p className="text-[13px] text-[#5B6675]">On iPhone, add this app to your home screen first (Share → Add to Home Screen), open it from there, then turn notifications on.</p>
            : <button type="button" className={BTN} onClick={async () => { const ok = await enableRiderPush(true).catch(() => false); setPush(await pushState()); if (!ok) setError("Notifications weren't turned on. Allow them when your phone asks.") }}>Turn on notifications</button>)}
          {push === 'blocked' && <p className="text-[13px] text-[#B25E00]">Notifications are blocked for this site. Open your browser's site settings, allow Notifications, then come back.</p>}
          {push === 'unsupported' && <p className="text-[13px] text-[#5B6675]">This browser can't show notifications. Use Chrome on Android, or add the app to your iPhone home screen.</p>}
        </Section>

        <Link href="/rider/notifications" className={`${CARD} flex items-center gap-3 p-4`}>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#3D47F2]"><Bell className="h-5 w-5" /></span>
          <span className="flex-1 font-bold">Notification history</span><ChevronRight className="h-5 w-5 text-[#A0A7B4]" />
        </Link>
        {me?.support_phone && (
          <a href={`tel:${me.support_phone.replace(/\s/g, '')}`} className={`${CARD} flex items-center gap-3 p-4`}>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#3D47F2]"><Headphones className="h-5 w-5" /></span>
            <span className="flex-1"><b className="block">Rider support</b><span className="text-[13px] text-[#5B6675]">Call Alcott dispatch · {me.support_phone}</span></span><ChevronRight className="h-5 w-5 text-[#A0A7B4]" />
          </a>
        )}
        <button type="button" onClick={signOut} className={`${CARD} flex w-full items-center gap-3 p-4 text-left text-[#C42820]`}>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDECEC]"><LogOut className="h-5 w-5" /></span><b>Sign out</b>
        </button>
        <p className="pb-4 text-center text-[12px] text-[#A0A7B4]">{r?.email}</p>
      </div>
      <BottomNav />
    </div>
  )
}
