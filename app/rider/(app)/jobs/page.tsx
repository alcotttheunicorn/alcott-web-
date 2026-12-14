'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { BottomNav, CARD, Header, JOB_STATUS, Pill, dayOf, timeOf } from '@/components/rider/ui'
import { naira, ref, riderApi, riderError, type RiderJob } from '@/lib/rider/api'

type Tab = 'today' | 'week' | 'issues' | 'all'
const lagosDay = (d: Date) => new Date(d.getTime() + 3600000).toISOString().slice(0, 10)

export default function RiderJobs() {
  const [jobs, setJobs] = useState<RiderJob[]>([])
  const [tab, setTab] = useState<Tab>('today')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([riderApi.jobs(undefined, 1), riderApi.jobs(undefined, 2)])
      .then(([a, b]) => setJobs([...a.jobs, ...b.jobs]))
      .catch((e) => setError(riderError(e)))
      .finally(() => setLoading(false))
  }, [])

  const shown = useMemo(() => {
    const today = lagosDay(new Date())
    const weekAgo = Date.now() - 7 * 86400000
    return jobs.filter((j) => {
      const at = new Date(j.completed_at || j.accepted_at || j.created_at)
      if (tab === 'today') return lagosDay(at) === today
      if (tab === 'week') return at.getTime() >= weekAgo
      if (tab === 'issues') return ['RETURNED', 'RETURNING', 'CANCELLED'].includes(j.status) || Boolean(j.problem)
      return true
    })
  }, [jobs, tab])

  const done = shown.filter((j) => ['DELIVERED', 'HANDED_OVER', 'RETURNED'].includes(j.status))
  const issues = jobs.filter((j) => ['RETURNED', 'RETURNING', 'CANCELLED'].includes(j.status) || j.problem).length

  return (
    <div className="min-h-[100dvh] pb-20">
      <Header title="Jobs" />
      <div className="flex gap-2 overflow-x-auto px-4 pt-3">
        {([['today', 'Today'], ['week', 'This week'], ['issues', `Issues · ${issues}`], ['all', 'All']] as [Tab, string][]).map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold ${tab === k ? 'bg-[#3D47F2] text-white' : 'bg-white text-[#5B6675] ring-1 ring-[#E6E8EE]'}`}>{l}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 px-4 pt-3">
        <div className={`${CARD} p-3`}><p className="text-[12px] text-[#7A8494]">Jobs</p><p className="text-xl font-bold">{done.length}</p></div>
        <div className={`${CARD} p-3`}><p className="text-[12px] text-[#7A8494]">Earned</p><p className="text-xl font-bold">{naira(done.reduce((s, j) => s + j.rider_pay, 0))}</p></div>
      </div>
      <div className="mt-3 space-y-2 px-4">
        {error && <p className="rounded-xl bg-[#FDECEC] px-3 py-2.5 text-sm text-[#C42820]">{error}</p>}
        {loading && <p className="py-6 text-center text-sm text-[#7A8494]">Loading…</p>}
        {!loading && !shown.length && <p className="py-10 text-center text-sm text-[#7A8494]">No jobs here yet.</p>}
        {shown.map((j) => {
          const [label, tone] = JOB_STATUS[j.status] || [j.status, 'grey' as const]
          const at = j.completed_at || j.accepted_at || j.created_at
          return (
            <Link key={j.id} href={`/rider/jobs/${j.id}`} className={`${CARD} flex items-center gap-3 p-4 active:bg-[#F6F7FB]`}>
              <div className="min-w-0 flex-1">
                <p className="font-bold">{ref(j)}</p>
                <p className="truncate text-[13px] text-[#5B6675]">{j.shipment?.sender_city} → {j.kind === 'TO_HUB' ? 'Hub' : j.shipment?.receiver_city} · {tab === 'today' ? timeOf(at) : `${dayOf(at)} ${timeOf(at)}`}</p>
              </div>
              <Pill tone={tone}>{label}</Pill>
              <span className="w-16 text-right font-bold">{naira(j.rider_pay)}</span>
            </Link>
          )
        })}
      </div>
      <BottomNav />
    </div>
  )
}
