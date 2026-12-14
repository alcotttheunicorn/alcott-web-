'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { BottomNav, CARD, Header, Pill, dayOf, timeOf } from '@/components/rider/ui'
import { useRider } from '@/components/rider/RiderProvider'
import { naira, riderApi, riderError, type Earnings } from '@/lib/rider/api'

const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const PAYOUT: Record<string, ['blue' | 'green' | 'red', string]> = { REQUESTED: ['blue', 'Processing'], PAID: ['green', 'Paid'], REJECTED: ['red', 'Not paid'] }

export default function RiderEarnings() {
  const { me } = useRider()
  const [data, setData] = useState<Earnings | null>(null)
  const [error, setError] = useState('')
  const [view, setView] = useState<'jobs' | 'payouts'>('jobs')

  useEffect(() => {
    riderApi.earnings().then(setData).catch((e) => setError(riderError(e)))
  }, [])

  const max = Math.max(1, ...(data?.days.map((d) => d.amount) || [1]))
  const todayIdx = (new Date(Date.now() + 3600000).getUTCDay() + 6) % 7
  const jobsThisWeek = data?.days.reduce((s, d) => s + d.jobs, 0) || 0
  const share = me ? Math.round(me.settings.local_rider_share * 100) : 85

  return (
    <div className="min-h-[100dvh] pb-20">
      <Header title="Earnings" />
      <div className="space-y-3 p-4">
        {error && <p className="rounded-xl bg-[#FDECEC] px-3 py-2.5 text-sm text-[#C42820]">{error}</p>}
        <div className="relative overflow-hidden rounded-2xl bg-[#3D47F2] p-5 text-white">
          <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#E5332A]" />
          <p className="relative text-sm text-white/85">Available to withdraw</p>
          <p className="relative mt-1 text-[32px] font-extrabold">{naira(data?.balance.available)}</p>
          <div className="relative mt-4 grid grid-cols-2 gap-2">
            <Link href="/rider/earnings/withdraw" className="flex h-11 items-center justify-center rounded-xl bg-white text-[15px] font-bold text-[#3D47F2]">Withdraw</Link>
            <button type="button" onClick={() => setView(view === 'jobs' ? 'payouts' : 'jobs')} className="flex h-11 items-center justify-center rounded-xl border border-white/60 text-[15px] font-bold">{view === 'jobs' ? 'History' : 'Jobs'}</button>
          </div>
        </div>
        <div className={`${CARD} p-4`}>
          <div className="flex items-baseline justify-between"><p className="font-bold">This week</p><p className="text-sm text-[#5B6675]"><b className="text-[#14202E]">{naira(data?.this_week)}</b> · {jobsThisWeek} jobs</p></div>
          <div className="mt-4 flex h-28 items-end gap-2">
            {(data?.days || DAY.map(() => ({ amount: 0, jobs: 0, date: '' }))).map((d, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1">
                <div className={`w-full rounded-md ${i === todayIdx ? 'bg-[#3D47F2]' : 'bg-[#C9CCFB]'}`} style={{ height: `${Math.max(4, (d.amount / max) * 100)}%` }} title={naira(d.amount)} />
                <span className="text-[11px] text-[#7A8494]">{DAY[i]}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[12px] text-[#7A8494]">Within Lagos: you keep {share}% of the fare (Alcott keeps {100 - share}%). Hub drop-offs: {naira(me?.settings.hub_dropoff_pay)} per package. Urgent jobs pay {Math.round((me?.settings.urgent_bonus ?? 0.25) * 100)}% more.</p>
        </div>
        <div className={`${CARD} divide-y divide-[#EEF0F4]`}>
          {view === 'jobs'
            ? (data?.recent.length ? data.recent.map((e) => (
                <div key={e.id} className="flex items-center gap-3 p-4">
                  <div className="min-w-0 flex-1"><p className="truncate font-semibold">{e.description}</p><p className="text-[12px] text-[#7A8494]">{dayOf(e.created_at)} · {timeOf(e.created_at)}</p></div>
                  <span className="font-bold">{naira(e.amount)}</span>
                </div>
              )) : <p className="p-6 text-center text-sm text-[#7A8494]">Your earnings show here after each job.</p>)
            : (data?.payouts.length ? data.payouts.map((p) => (
                <div key={p.id} className="flex items-center gap-3 p-4">
                  <div className="min-w-0 flex-1"><p className="font-semibold">{p.bank_name} ****{p.account_number.slice(-4)}</p><p className="text-[12px] text-[#7A8494]">{dayOf(p.created_at)}{p.reference ? ` · ref ${p.reference}` : ''}{p.fee ? ` · fee ${naira(p.fee)}` : ''}</p></div>
                  <Pill tone={PAYOUT[p.status][0]}>{PAYOUT[p.status][1]}</Pill>
                  <span className="font-bold">{naira(p.amount)}</span>
                </div>
              )) : <p className="p-6 text-center text-sm text-[#7A8494]">No withdrawals yet.</p>)}
        </div>
      </div>
      <BottomNav />
    </div>
  )
}
