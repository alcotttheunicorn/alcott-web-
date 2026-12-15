'use client'

import { useEffect, useRef, useState } from 'react'
import { Camera, CheckCircle2, Clock, FileText, LogOut, Phone, XCircle } from 'lucide-react'
import { useRider } from './RiderProvider'
import { BTN, CARD, Header, Pill, dayOf } from './ui'
import { riderApi, riderError, type ApplicationItem } from '@/lib/rider/api'
import { shrinkImage } from '@/lib/rider/image'

const STATUS: Record<ApplicationItem['status'], ['green' | 'orange' | 'red' | 'grey', string]> = {
  DONE: ['green', 'Added'], PENDING: ['green', 'Added'], VERIFIED: ['green', 'Approved'], REJECTED: ['red', 'Upload again'], MISSING: ['grey', 'Missing'],
}

export const GUARANTOR_FORM = '/rider/alcott-rider-guarantor-form.pdf'

const HINT: Record<string, string> = {
  PHOTO: 'A clear photo of your face, no cap or sunglasses',
  LICENCE: 'Front of your licence, all text readable',
  NIN: 'Your NIN slip or national ID card',
  VEHICLE_PAPERS: 'Vehicle licence and proof of ownership',
  GUARANTOR: 'Print it, fill it in, have your guarantor sign, then photograph both pages side by side',
}

/** What riders who signed up themselves see until Alcott approves them. */
export function Application() {
  const { me, refreshMe, signOut, setToast } = useRider()
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [target, setTarget] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  // Check now and then, so approval shows without reopening the app.
  useEffect(() => {
    const t = window.setInterval(() => document.visibilityState === 'visible' && refreshMe(), 30000)
    return () => window.clearInterval(t)
  }, [refreshMe])

  if (!me) return <div className="flex min-h-[100dvh] items-center justify-center text-sm text-[#7A8494]">Loading…</div>
  const r = me.rider
  const app = me.application
  const sent = r.status === 'PENDING' && Boolean(r.applied_at)
  const declined = r.status === 'REJECTED'

  const pick = (key: string) => {
    setTarget(key)
    setTimeout(() => fileRef.current?.click(), 0)
  }

  const upload = async (file: File) => {
    setBusy(target)
    setError('')
    try {
      const blob = await shrinkImage(file, target === 'PHOTO' ? 900 : 1800)
      if (target === 'PHOTO') await riderApi.uploadPhoto(blob)
      else await riderApi.uploadDocument(target, blob)
      await refreshMe()
    } catch (e) {
      setError(riderError(e))
    } finally {
      setBusy('')
    }
  }

  const submit = async () => {
    setBusy('submit')
    setError('')
    try {
      await riderApi.submitApplication()
      await refreshMe()
      setToast('Application sent. We usually review within 1–2 working days.')
      window.scrollTo({ top: 0 })
    } catch (e) {
      setError(riderError(e))
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="min-h-[100dvh] bg-[#F6F7FB] pb-10">
      <Header title="Your application" right={<button type="button" aria-label="Sign out" onClick={signOut} className="flex h-10 w-10 items-center justify-center rounded-full"><LogOut className="h-5 w-5 text-[#7A8494]" /></button>} />
      <input ref={fileRef} type="file" accept="image/*" capture={target === 'PHOTO' ? 'user' : 'environment'} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = '' }} />
      <div className="space-y-3 p-4">
        {sent ? (
          <div className="rounded-2xl bg-[#3D47F2] p-5 text-white">
            <Clock className="h-7 w-7" />
            <h2 className="mt-3 text-xl font-extrabold">We're reviewing your application</h2>
            <p className="mt-1 text-sm text-white/85">Sent {dayOf(r.applied_at)}. We check your photo and licence, usually within 1–2 working days. You'll get an email and a notification when you're approved.</p>
          </div>
        ) : declined ? (
          <div className="rounded-2xl bg-[#FDECEC] p-5">
            <XCircle className="h-7 w-7 text-[#C42820]" />
            <h2 className="mt-3 text-xl font-extrabold text-[#14202E]">Your application needs changes</h2>
            {r.review_note && <p className="mt-2 rounded-xl bg-white p-3 text-sm text-[#14202E]">{r.review_note}</p>}
            <p className="mt-2 text-sm text-[#5B6675]">Fix the items below, then send it again.</p>
          </div>
        ) : (
          <div className={`${CARD} p-5`}>
            <p className="text-sm font-semibold text-[#3D47F2]">Step 3 of 3</p>
            <h2 className="mt-1 text-xl font-extrabold">Hi {r.first_name}, add your photo and papers</h2>
            <p className="mt-1 text-sm text-[#5B6675]">Alcott checks all of these before you can take jobs: your photo, licence, NIN slip, vehicle papers and a signed guarantor form. Clear photos get approved faster.</p>
          </div>
        )}

        <div className={`${CARD} divide-y divide-[#EEF0F4]`}>
          {app?.items.map((i) => {
            const [tone, text] = STATUS[i.status]
            const isPhoto = i.key === 'PHOTO'
            return (
              <div key={i.key} className="flex items-center gap-3 p-4">
                {isPhoto && r.profile_pic_link ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.profile_pic_link} alt="Your photo" className="h-11 w-11 rounded-full object-cover" />
                ) : (
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${i.done ? 'bg-[#E7F7EE] text-[#12803F]' : 'bg-[#EEF0FF] text-[#3D47F2]'}`}>
                    {i.done ? <CheckCircle2 className="h-5 w-5" /> : isPhoto ? <Camera className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{i.label}{i.required ? '' : <span className="font-normal text-[#7A8494]"> · optional</span>}</p>
                  {i.note ? <p className="text-[12px] text-[#C42820]">{i.note}</p> : <p className="text-[12px] text-[#7A8494]">{HINT[i.key] || 'Photo of the document'}</p>}
                  {i.key === 'GUARANTOR' && <a href={GUARANTOR_FORM} download className="mt-1 inline-block text-[13px] font-semibold text-[#3D47F2]">Download the guarantor form (PDF)</a>}
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Pill tone={tone}>{text}</Pill>
                  {!sent && <button type="button" disabled={Boolean(busy)} onClick={() => pick(i.key)} className="text-sm font-semibold text-[#3D47F2]">{busy === i.key ? 'Uploading…' : i.done ? 'Replace' : isPhoto ? 'Take photo' : 'Upload'}</button>}
                </div>
              </div>
            )
          })}
        </div>

        {error && <p className="rounded-xl bg-[#FDECEC] px-3 py-2.5 text-sm text-[#C42820]">{error}</p>}

        {!sent && (
          <>
            <button type="button" className={BTN} disabled={!app?.ready || busy === 'submit'} onClick={submit}>{busy === 'submit' ? 'Sending…' : declined ? 'Send again for review' : 'Send for review'}</button>
            {!app?.ready && <p className="text-center text-[12px] text-[#7A8494]">Add everything marked Missing to send your application.</p>}
          </>
        )}

        <div className={`${CARD} p-4 text-sm`}>
          <p className="font-bold">Your details</p>
          <p className="mt-1 text-[#5B6675]">{r.first_name} {r.last_name} · {r.phone_number}</p>
          <p className="text-[#5B6675]">{r.email}</p>
          <p className="text-[#5B6675]">{r.vehicle_type.charAt(0) + r.vehicle_type.slice(1).toLowerCase()}{r.plate_number ? ` · ${r.plate_number}` : ''}{r.zone ? ` · ${r.zone}` : ''}</p>
        </div>
        <a href={`tel:${me.support_phone.replace(/\s/g, '')}`} className={`${CARD} flex items-center gap-3 p-4 text-sm`}>
          <Phone className="h-5 w-5 text-[#3D47F2]" /><span className="flex-1">Questions? Call Alcott riders support</span><span className="font-semibold text-[#3D47F2]">{me.support_phone}</span>
        </a>
      </div>
    </div>
  )
}
