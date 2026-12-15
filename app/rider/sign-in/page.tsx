'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Bike, Eye, EyeOff } from 'lucide-react'
import { riderApi, riderError, riderToken } from '@/lib/rider/api'
import Link from 'next/link'
import { BTN, BTN_OUT, INPUT } from '@/components/rider/ui'

export default function RiderSignIn() {
  const router = useRouter()
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (riderToken.get()) router.replace('/rider')
  }, [router])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { token } = await riderApi.login(login.trim(), password)
      riderToken.set(token)
      router.replace('/rider')
    } catch (err) {
      setError(riderError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-white">
      <div className="relative overflow-hidden bg-[#3D47F2] px-6 pb-14 pt-[calc(28px+env(safe-area-inset-top))] text-white">
        <div className="absolute -right-16 top-10 h-48 w-48 rounded-full bg-[#E5332A]" />
        <p className="relative text-lg font-extrabold">Alcott</p>
        <h1 className="relative mt-8 text-[30px] font-extrabold leading-tight">Ride with Alcott</h1>
        <p className="relative mt-2 max-w-[240px] text-[15px] text-white/85">Get delivery requests near you and get paid weekly.</p>
      </div>
      <form onSubmit={submit} className="relative z-10 -mt-6 flex flex-1 flex-col rounded-t-3xl bg-white px-6 pt-7">
        <h2 className="text-xl font-bold">Sign in</h2>
        <label className="mt-5 text-sm font-semibold" htmlFor="login">Phone number or email</label>
        <input id="login" className={`${INPUT} mt-1.5`} value={login} onChange={(e) => setLogin(e.target.value)} placeholder="0803 412 7788" autoComplete="username" inputMode="email" required />
        <label className="mt-4 text-sm font-semibold" htmlFor="pw">Password</label>
        <div className="relative mt-1.5">
          <input id="pw" type={show ? 'text' : 'password'} className={`${INPUT} pr-12`} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)} className="absolute right-3 top-3.5 text-[#7A8494]">{show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
        </div>
        {error && <p className="mt-3 rounded-xl bg-[#FDECEC] px-3 py-2.5 text-sm text-[#C42820]">{error}</p>}
        <button type="submit" disabled={busy} className={`${BTN} mt-6`}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="mt-3 text-center text-[13px] text-[#7A8494]">Forgot your password? Call Alcott dispatch to send a new set-up link.</p>
        <div className="mb-[calc(20px+env(safe-area-inset-bottom))] mt-auto rounded-2xl bg-[#F1F3F7] p-4 text-[13px] text-[#5B6675]">
          <div className="flex items-start gap-3">
            <Bike className="mt-0.5 h-5 w-5 shrink-0 text-[#3D47F2]" />
            <p><b className="text-[#14202E]">New rider?</b> Apply with your phone. Add your photo, licence, NIN slip, vehicle papers and a signed guarantor form, and start getting requests once Alcott approves you.</p>
          </div>
          <Link href="/rider/apply" className={`${BTN_OUT} mt-3`}>Apply to ride</Link>
        </div>
      </form>
    </div>
  )
}
