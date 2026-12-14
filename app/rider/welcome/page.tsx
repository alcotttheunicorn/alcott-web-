'use client'

import { Suspense, useEffect, useState, type FormEvent } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { riderApi, riderError, riderToken } from '@/lib/rider/api'
import { BTN, INPUT } from '@/components/rider/ui'

function Welcome() {
  const router = useRouter()
  const token = useSearchParams().get('token') || ''
  const [who, setWho] = useState<{ first_name: string; email: string } | null>(null)
  const [error, setError] = useState('')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!token) return setError('This link is missing its code. Open the link from your email again.')
    riderApi.checkInvite(token).then(setWho).catch((e) => setError(riderError(e)))
  }, [token])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (pw.length < 8) return setError('Use at least 8 characters.')
    if (pw !== pw2) return setError("The passwords don't match.")
    setBusy(true)
    setError('')
    try {
      const res = await riderApi.acceptInvite(token, pw)
      riderToken.set(res.token)
      router.replace('/rider')
    } catch (err) {
      setError(riderError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-[100dvh] bg-white px-6 pt-[calc(32px+env(safe-area-inset-top))]">
      <p className="text-lg font-extrabold text-[#3D47F2]">Alcott Riders</p>
      <h1 className="mt-6 text-[26px] font-extrabold leading-tight">{who ? `Welcome, ${who.first_name}` : 'Welcome'}</h1>
      <p className="mt-2 text-[15px] text-[#5B6675]">Set a password for your rider app. You'll sign in with your phone number or {who?.email || 'email'}.</p>
      {who && (
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="text-sm font-semibold" htmlFor="pw">New password</label>
            <input id="pw" type="password" className={`${INPUT} mt-1.5`} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" minLength={8} required />
          </div>
          <div>
            <label className="text-sm font-semibold" htmlFor="pw2">Type it again</label>
            <input id="pw2" type="password" className={`${INPUT} mt-1.5`} value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" required />
          </div>
          <button type="submit" disabled={busy} className={BTN}>{busy ? 'Saving…' : 'Set password and start'}</button>
        </form>
      )}
      {error && <p className="mt-4 rounded-xl bg-[#FDECEC] px-3 py-2.5 text-sm text-[#C42820]">{error}</p>}
      <div className="mt-8 rounded-2xl bg-[#F1F3F7] p-4 text-[13px] text-[#5B6675]">
        <b className="text-[#14202E]">Add it to your home screen</b>
        <p className="mt-1">Android (Chrome): tap ⋮ then “Install app”. iPhone (Safari): tap Share then “Add to Home Screen”. It then opens like a normal app.</p>
      </div>
    </div>
  )
}

export default function RiderWelcome() {
  return (
    <Suspense fallback={null}>
      <Welcome />
    </Suspense>
  )
}
