'use client'

import type { ReactNode } from 'react'

export const CARD = 'rounded-[20px] border border-[#E6E8EE] bg-white'

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#14202E] sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-[15px] text-[#5B6675]">{subtitle}</p>}
      </div>
      {actions}
    </div>
  )
}

export function Tabs<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: [T, string][]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-[#F1F3F7] p-1">
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={value === key}
          onClick={() => onChange(key)}
          className={`h-9 shrink-0 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
            value === key ? 'bg-white text-[#14202E] shadow-sm' : 'text-[#5B6675] hover:text-[#14202E]'
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

const STATUS_STYLES: Record<string, string> = {
  green: 'bg-[#E6F4EC] text-[#1E6B3C]',
  blue: 'bg-[#EEF0FF] text-[#3D47F2]',
  orange: 'bg-[#FFF1E6] text-[#B4470C]',
  red: 'bg-[#FDECEA] text-[#B42318]',
  grey: 'bg-[#F1F3F7] text-[#5B6675]',
}

export function StatusPill({ tone, children }: { tone: keyof typeof STATUS_STYLES; children: ReactNode }) {
  return <span className={`status-pill inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_STYLES[tone]}`}>{children}</span>
}

export function shipmentStatus(status?: string): { label: string; tone: keyof typeof STATUS_STYLES } {
  switch ((status || '').toUpperCase()) {
    case 'UNPAID': return { label: 'Awaiting payment', tone: 'orange' }
    case 'SUBMITTED': return { label: 'Booked', tone: 'blue' }
    case 'ON_PROCESS': return { label: 'On the way', tone: 'blue' }
    case 'DELIVERED': return { label: 'Delivered', tone: 'green' }
    case 'CANCELLED': return { label: 'Cancelled', tone: 'red' }
    default: return { label: (status || 'Unknown').replace(/_/g, ' ').toLowerCase(), tone: 'grey' }
  }
}

export function quoteStatus(status?: string): { label: string; tone: keyof typeof STATUS_STYLES } {
  switch (status) {
    case 'REQUESTED': return { label: 'Being priced', tone: 'grey' }
    case 'QUOTED': return { label: 'Quote ready', tone: 'orange' }
    case 'ACCEPTED': return { label: 'Accepted', tone: 'blue' }
    case 'PAID': return { label: 'Paid', tone: 'green' }
    case 'DECLINED': return { label: 'Declined', tone: 'grey' }
    case 'CANCELLED': return { label: 'Cancelled', tone: 'grey' }
    case 'EXPIRED': return { label: 'Expired', tone: 'red' }
    default: return { label: status || 'Unknown', tone: 'grey' }
  }
}

export function naira(amount?: number | null) {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return '—'
  return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(amount)
}

export function shortDate(value?: string | null) {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

export function longDate(value?: string | null) {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function EmptyRow({ children }: { children: ReactNode }) {
  return <div className="px-5 py-10 text-center text-[15px] text-[#5B6675]">{children}</div>
}
