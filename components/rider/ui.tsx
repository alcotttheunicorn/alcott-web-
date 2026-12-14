'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useRef, type ReactNode } from 'react'
import { ChevronLeft, Home, List, RefreshCw, Wallet, User, WifiOff, X } from 'lucide-react'
import { useRider } from './RiderProvider'

export const BLUE = '#3D47F2'
export const BTN = 'flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#3D47F2] px-4 text-[15px] font-bold text-white active:bg-[#2A33D6] disabled:opacity-50'
export const BTN_OUT = 'flex h-12 w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#3D47F2] bg-white px-4 text-[15px] font-bold text-[#3D47F2] active:bg-[#EEF0FF] disabled:opacity-50'
export const BTN_RED = 'flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#E5332A] px-4 text-[15px] font-bold text-white active:bg-[#C42820] disabled:opacity-50'
export const INPUT = 'h-12 w-full rounded-xl border border-[#D5D9E3] bg-white px-3.5 text-[15px] text-[#14202E] outline-none focus:border-[#3D47F2] focus:ring-2 focus:ring-[#3D47F2]/20'
export const CARD = 'rounded-2xl border border-[#E6E8EE] bg-white'

export function Header({ title, back, right }: { title: ReactNode; back?: string | true; right?: ReactNode }) {
  const router = useRouter()
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-[#EEF0F4] bg-white/95 px-3 backdrop-blur">
      {back && (
        <button type="button" aria-label="Back" onClick={() => (back === true ? router.back() : router.push(back))} className="flex h-10 w-10 items-center justify-center rounded-full active:bg-[#F1F3F7]">
          <ChevronLeft className="h-6 w-6 text-[#14202E]" />
        </button>
      )}
      <h1 className="min-w-0 flex-1 truncate text-[17px] font-bold text-[#14202E]">{title}</h1>
      {right}
    </header>
  )
}

const NAV = [
  { href: '/rider', label: 'Home', icon: Home },
  { href: '/rider/jobs', label: 'Jobs', icon: List },
  { href: '/rider/earnings', label: 'Earnings', icon: Wallet },
  { href: '/rider/profile', label: 'Profile', icon: User },
]

export function BottomNav() {
  const path = usePathname()
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-md border-t border-[#E6E8EE] bg-white pb-[env(safe-area-inset-bottom)]">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = href === '/rider' ? path === '/rider' : path.startsWith(href)
        return (
          <Link key={href} href={href} className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${active ? 'text-[#3D47F2]' : 'text-[#7A8494]'}`}>
            <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}

export function NetBanner() {
  const { netOk, pending, flush } = useRider()
  if (netOk && !pending) return null
  if (netOk) {
    return (
      <button type="button" onClick={() => flush()} className="sticky top-0 z-40 flex w-full items-center gap-2 bg-[#3D47F2] px-4 py-2 text-left text-[13px] text-white">
        <RefreshCw className="h-4 w-4 animate-spin" /> Sending {pending} saved step{pending === 1 ? '' : 's'}… <span className="ml-auto text-white/70">Tap to retry</span>
      </button>
    )
  }
  return (
    <div className="sticky top-0 z-40 flex items-center gap-2 bg-[#14202E] px-4 py-2 text-[13px] text-white">
      <WifiOff className="h-4 w-4" /> <b>No network.</b> You can keep working.
      <span className="ml-auto text-white/60">{pending ? `${pending} saved` : 'Retrying…'}</span>
    </div>
  )
}

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} style={{ fontSize: size, lineHeight: 1 }} className={i <= Math.round(value) ? 'text-[#F5A623]' : 'text-[#D5D9E3]'}>★</span>)}
    </span>
  )
}

export function Toast() {
  const { toast, setToast } = useRider()
  if (!toast) return null
  return (
    <div className="fixed inset-x-3 top-3 z-50 mx-auto flex max-w-md items-start gap-3 rounded-2xl border border-[#E6E8EE] bg-white p-3.5 shadow-lg">
      <p className="flex-1 text-sm font-semibold text-[#14202E]">{toast}</p>
      <button type="button" aria-label="Close" onClick={() => setToast(null)}><X className="h-4 w-4 text-[#7A8494]" /></button>
    </div>
  )
}

export function Pill({ tone = 'blue', children }: { tone?: 'blue' | 'green' | 'red' | 'orange' | 'grey'; children: ReactNode }) {
  const s = { blue: 'bg-[#EEF0FF] text-[#3D47F2]', green: 'bg-[#E7F7EE] text-[#12803F]', red: 'bg-[#FDECEC] text-[#C42820]', orange: 'bg-[#FFF3E0] text-[#B25E00]', grey: 'bg-[#F1F3F7] text-[#5B6675]' }[tone]
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${s}`}>{children}</span>
}

export const JOB_STATUS: Record<string, [string, 'blue' | 'green' | 'red' | 'orange' | 'grey']> = {
  ACCEPTED: ['To pick-up', 'blue'], AT_PICKUP: ['At pick-up', 'blue'], PICKED_UP: ['On the way', 'blue'], AT_DROPOFF: ['At drop-off', 'blue'],
  DELIVERED: ['Delivered', 'green'], AT_HUB: ['At hub', 'orange'], HANDED_OVER: ['To hub', 'green'], RETURNING: ['Returning', 'orange'],
  RETURNED: ['Returned', 'red'], CANCELLED: ['Cancelled', 'grey'], WAITING: ['Waiting', 'grey'], OFFERED: ['Offered', 'grey'],
}

/** Four boxes for a 4-digit code. */
export function CodeInput({ value, onChange, length = 4 }: { value: string; onChange: (v: string) => void; length?: number }) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <div className="relative flex gap-2.5" onClick={() => ref.current?.focus()}>
      {Array.from({ length }, (_, i) => (
        <div key={i} className={`flex h-14 w-12 items-center justify-center rounded-xl border-[1.5px] text-2xl font-bold text-[#14202E] ${i === value.length ? 'border-[#3D47F2]' : 'border-[#D5D9E3]'}`}>
          {value[i] || ''}
        </div>
      ))}
      <input
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, length))}
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label="Code"
        className="absolute inset-0 h-full w-full opacity-0"
      />
    </div>
  )
}

export function Sheet({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-[#14202E]/40" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(20px+env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#D5D9E3]" />
        {children}
      </div>
    </div>
  )
}

export function Row({ label, value, strong }: { label: ReactNode; value: ReactNode; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 py-1.5 text-[14px] ${strong ? 'font-bold text-[#14202E]' : 'text-[#5B6675]'}`}>
      <span>{label}</span>
      <span className={strong ? 'text-[#3D47F2]' : 'text-[#14202E]'}>{value}</span>
    </div>
  )
}

export function Initials({ name, size = 40 }: { name: string; size?: number }) {
  const t = name.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join('') || '?'
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#FDECEC] font-bold text-[#C42820]" style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {t}
    </span>
  )
}

export function Stops({ pickup, dropoff }: { pickup: string; dropoff: string }) {
  return (
    <div className="mt-3 space-y-2 text-[14px]">
      <p className="flex gap-2.5"><span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#3D47F2]" /><span className="line-clamp-2">{pickup}</span></p>
      <p className="flex gap-2.5"><span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-sm bg-[#E5332A]" /><span className="line-clamp-2">{dropoff}</span></p>
    </div>
  )
}

export const timeOf = (s?: string | null) => (s ? new Date(s).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Lagos' }) : '')
export const dayOf = (s?: string | null) => (s ? new Date(s).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' }) : '')
