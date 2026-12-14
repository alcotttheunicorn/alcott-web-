'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { JobStatus } from '@/lib/api/admin-riders-api'
import { JOB_LABEL } from '@/lib/api/admin-riders-api'

/** Loads data and refreshes it every `ms` while the tab is visible. */
export function usePoll<T>(load: () => Promise<T>, ms = 15000, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [loading, setLoading] = useState(true)
  const loader = useRef(load)
  loader.current = load
  const reload = useCallback(async () => {
    try {
      setData(await loader.current())
      setError(null)
    } catch (e) {
      setError(e)
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    setLoading(true)
    reload()
    if (!ms) return
    const t = window.setInterval(() => document.visibilityState === 'visible' && reload(), ms)
    return () => window.clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload, ms, ...deps])
  return { data, error, loading, reload }
}

const TONE: Record<JobStatus, string> = {
  WAITING: 'bg-[#FDECEA] text-[#B42318]', OFFERED: 'bg-[#FFF6EE] text-[#B4470C]', ACCEPTED: 'bg-[#EEF0FF] text-[#3D47F2]', AT_PICKUP: 'bg-[#EEF0FF] text-[#3D47F2]',
  PICKED_UP: 'bg-[#EEF0FF] text-[#3D47F2]', AT_DROPOFF: 'bg-[#EEF0FF] text-[#3D47F2]', DELIVERED: 'bg-[#E6F4EC] text-[#1E6B3C]', AT_HUB: 'bg-[#FFF6EE] text-[#B4470C]',
  HANDED_OVER: 'bg-[#E6F4EC] text-[#1E6B3C]', RETURNING: 'bg-[#FFF6EE] text-[#B4470C]', RETURNED: 'bg-[#FDECEA] text-[#B42318]', CANCELLED: 'bg-[#F1F3F7] text-[#5B6675]',
}

export function JobPill({ status }: { status: JobStatus }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${TONE[status]}`}>{JOB_LABEL[status]}</span>
}

export function Chip({ tone = 'grey', children }: { tone?: 'grey' | 'blue' | 'red' | 'green' | 'orange'; children: ReactNode }) {
  const s = { grey: 'bg-[#F1F3F7] text-[#5B6675]', blue: 'bg-[#EEF0FF] text-[#3D47F2]', red: 'bg-[#FDECEA] text-[#B42318]', green: 'bg-[#E6F4EC] text-[#1E6B3C]', orange: 'bg-[#FFF6EE] text-[#B4470C]' }[tone]
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${s}`}>{children}</span>
}

export const ago = (iso?: string | null) => {
  if (!iso) return '–'
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  return h < 24 ? `${h}h ${m % 60}m ago` : `${Math.floor(h / 24)}d ago`
}

export const clock = (iso?: string | null) => (iso ? new Date(iso).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Lagos' }) : '–')
