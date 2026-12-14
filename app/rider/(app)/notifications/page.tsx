'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Bell } from 'lucide-react'
import { CARD, Header, dayOf, timeOf } from '@/components/rider/ui'
import { riderApi, riderError } from '@/lib/rider/api'

type Item = Awaited<ReturnType<typeof riderApi.notifications>>[number]

export default function RiderNotifications() {
  const [items, setItems] = useState<Item[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    riderApi.notifications().then(setItems).catch((e) => setError(riderError(e)))
  }, [])
  return (
    <div className="min-h-[100dvh]">
      <Header title="Notifications" back="/rider" />
      <div className="space-y-2 p-4">
        {error && <p className="rounded-xl bg-[#FDECEC] px-3 py-2.5 text-sm text-[#C42820]">{error}</p>}
        {items && !items.length && <p className="py-10 text-center text-sm text-[#7A8494]">Nothing yet. New requests, payouts and messages from dispatch show here.</p>}
        {items?.map((n) => {
          const body = (
            <div className={`${CARD} flex gap-3 p-4`}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#3D47F2]"><Bell className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1"><p className="font-bold">{n.title}</p><p className="text-[13px] text-[#5B6675]">{n.body}</p></div>
              <span className="shrink-0 text-[11px] text-[#A0A7B4]">{dayOf(n.created_at)} {timeOf(n.created_at)}</span>
            </div>
          )
          return n.link?.startsWith('/rider') ? <Link key={n.id} href={n.link}>{body}</Link> : <div key={n.id}>{body}</div>
        })}
      </div>
    </div>
  )
}
