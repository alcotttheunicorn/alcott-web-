'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff } from 'lucide-react'
import { riderApi, riderError, riderToken, VEHICLE, type Rider } from '@/lib/rider/api'
import { BTN, BTN_OUT, Header, INPUT } from '@/components/rider/ui'

export default function RiderApply() {
  const router = useRouter()
  const [step, setStep] = useState<1 | 2>(1)
  const [f, setF] = useState({ first_name: '', last_name: '', phone_number: '', email: '', password: '', vehicle_type: 'MOTORBIKE' as Rider['vehicle_type'], plate_number: '', zone: '' })
  const [show, setShow] = useState(false)
  const [agree, setAgree] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  const next = (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (f.phone_number.replace(/\D/g, '').length < 10) return setError('Enter your phone number, e.g. 0803 412 7788')
    if (f.password.length < 8) return setError('Use at least 8 characters for your password')
    setStep(2)
    window.scrollTo({ top: 0 })
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const res = await riderApi.apply({ ...f, email: f.email.trim(), first_name: f.first_name.trim(), last_name: f.last_name.trim() })
      riderToken.set(res.token)
      router.replace('/rider')
    } catch (err) {
      setError(riderError(err))
      if (/email|phone|name|password/i.test(riderError(err))) setStep(1)
    } finally {
      setBusy(false)
    }
  }

  const label = 'mt-4 block text-sm font-semibold'
  return (
    <div className="min-h-[100dvh] bg-white pb-10">
      <Header title="Apply to ride" back="/rider/sign-in" right={<span className="pr-2 text-sm text-[#7A8494]">Step {step} of 3</span>} />
      <div className="px-5">
        <div className="mt-3 flex gap-1.5">{[1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-[#3D47F2]' : 'bg-[#E6E8EE]'}`} />)}</div>
        {step === 1 ? (
          <form onSubmit={next}>
            <h2 className="mt-5 text-xl font-bold">About you</h2>
            <p className="mt-1 text-sm text-[#5B6675]">Use your real name as it appears on your licence.</p>
            <div className="grid grid-cols-2 gap-3">
              <label className={label}>First name<input className={`${INPUT} mt-1.5`} value={f.first_name} onChange={set('first_name')} autoComplete="given-name" required /></label>
              <label className={label}>Last name<input className={`${INPUT} mt-1.5`} value={f.last_name} onChange={set('last_name')} autoComplete="family-name" required /></label>
            </div>
            <label className={label}>Phone number<input className={`${INPUT} mt-1.5`} value={f.phone_number} onChange={set('phone_number')} inputMode="tel" autoComplete="tel" placeholder="0803 412 7788" required /></label>
            <label className={label}>Email<input className={`${INPUT} mt-1.5`} type="email" value={f.email} onChange={set('email')} autoComplete="email" required /></label>
            <p className="mt-1 text-[12px] text-[#7A8494]">Use an email you don't already use for an Alcott customer account.</p>
            <label className={label} htmlFor="pw">Password</label>
            <div className="relative mt-1.5">
              <input id="pw" type={show ? 'text' : 'password'} className={`${INPUT} pr-12`} value={f.password} onChange={set('password')} autoComplete="new-password" minLength={8} required />
              <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)} className="absolute right-3 top-3.5 text-[#7A8494]">{show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
            </div>
            {error && <p className="mt-4 rounded-xl bg-[#FDECEC] px-3 py-2.5 text-sm text-[#C42820]">{error}</p>}
            <button type="submit" className={`${BTN} mt-6`}>Continue</button>
            <p className="mt-4 text-center text-sm text-[#5B6675]">Already applied? <Link href="/rider/sign-in" className="font-semibold text-[#3D47F2]">Sign in</Link></p>
          </form>
        ) : (
          <form onSubmit={submit}>
            <h2 className="mt-5 text-xl font-bold">Your vehicle</h2>
            <p className="mt-1 text-sm text-[#5B6675]">Next you'll add your photo, licence, NIN slip, vehicle papers and a signed guarantor form (you can download the form in the app).</p>
            <div className={label}>Vehicle</div>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(Object.keys(VEHICLE) as Rider['vehicle_type'][]).map((v) => (
                <button key={v} type="button" onClick={() => setF({ ...f, vehicle_type: v })} className={`h-12 rounded-xl border-[1.5px] text-[15px] font-semibold ${f.vehicle_type === v ? 'border-[#3D47F2] bg-[#EEF0FF] text-[#3D47F2]' : 'border-[#D5D9E3] text-[#14202E]'}`}>{VEHICLE[v]}</button>
              ))}
            </div>
            {f.vehicle_type !== 'BICYCLE' && <label className={label}>Plate number<input className={`${INPUT} mt-1.5 uppercase`} value={f.plate_number} onChange={set('plate_number')} placeholder="LND 482 QK" required /></label>}
            <label className={label}>Areas you can ride in<input className={`${INPUT} mt-1.5`} value={f.zone} onChange={set('zone')} placeholder="Yaba, Surulere, Ebute Metta" /></label>
            <label className="mt-5 flex items-start gap-3 text-sm text-[#5B6675]">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#3D47F2]" />
              <span>I agree that Alcott can check my licence, ID and vehicle papers, and that I'll never collect money from customers (all orders are paid before pick-up).</span>
            </label>
            {error && <p className="mt-4 rounded-xl bg-[#FDECEC] px-3 py-2.5 text-sm text-[#C42820]">{error}</p>}
            <div className="mt-6 grid grid-cols-[1fr_2fr] gap-3">
              <button type="button" className={BTN_OUT} onClick={() => setStep(1)}>Back</button>
              <button type="submit" className={BTN} disabled={busy || !agree}>{busy ? 'Creating account…' : 'Create account'}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
