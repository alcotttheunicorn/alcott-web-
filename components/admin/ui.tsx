'use client'

import type { ReactNode } from 'react'

export const ACARD = 'rounded-2xl border border-[#E6E8EE] bg-white'
export const AINPUT = 'h-[42px] w-full rounded-[10px] border border-[#D5D9E2] bg-white px-3 text-sm text-[#14202E] outline-none focus:border-[#3D47F2] focus:ring-2 focus:ring-[#3D47F2]/20'
export const ABTN = 'inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#3D47F2] bg-[#3D47F2] px-4 text-sm font-semibold text-white hover:bg-[#2A33D6] disabled:opacity-60'
export const ABTN_OUTLINE = 'inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#D5D9E2] bg-white px-4 text-sm font-semibold text-[#14202E] hover:bg-[#F7F8FB] disabled:opacity-60'

export function AdminTitle({ title, subtitle, actions, badge }: { title: string; subtitle?: ReactNode; actions?: ReactNode; badge?: string }) {
  return (
    <div className="mb-5 flex flex-col justify-between gap-3.5 sm:flex-row sm:items-center">
      <div className="min-w-0">
        <h1 className="flex items-center gap-2 text-[26px] font-bold tracking-[-0.4px] text-[#14202E]">
          {title}
          {badge && <span className="rounded-[5px] bg-[#E5332A] px-1.5 py-0.5 text-[10px] font-bold tracking-[1px] text-white">{badge}</span>}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-[#5B6675]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
    </div>
  )
}

export function Stat({ label, value, note, tone }: { label: string; value: ReactNode; note?: ReactNode; tone?: 'green' | 'orange' | 'red' }) {
  const color = tone === 'green' ? 'text-[#1E7A43]' : tone === 'orange' ? 'text-[#B4470C]' : tone === 'red' ? 'text-[#B42318]' : 'text-[#14202E]'
  return (
    <div className="flex flex-col gap-1.5 rounded-2xl border border-[#E6E8EE] bg-white px-5 py-[18px]">
      <p className="text-[13px] text-[#5B6675]">{label}</p>
      <p className={`text-[28px] font-bold leading-tight tracking-[-0.5px] ${color}`}>{value}</p>
      {note && <p className="text-[13px] text-[#5B6675]">{note}</p>}
    </div>
  )
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, ReactNode][] }) {
  return (
    <div role="tablist" className="inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-[#EEF0F5] p-1">
      {options.map(([k, label]) => (
        <button key={k} type="button" role="tab" aria-selected={value === k} onClick={() => onChange(k)} className={`h-[34px] shrink-0 whitespace-nowrap rounded-[9px] px-3.5 text-sm ${value === k ? 'bg-white font-semibold text-[#14202E] shadow-[0_1px_3px_rgba(20,32,46,.12)]' : 'font-medium text-[#475467]'}`}>
          {label}
        </button>
      ))}
    </div>
  )
}

/** A status chip with a dot, as in the admin design. */
export function Chip({ tone = 'n', children }: { tone?: 'b' | 'g' | 'o' | 'r' | 'n'; children: ReactNode }) {
  const cls = { b: 'bg-[#EEF0FF] text-[#2A33D6]', g: 'bg-[#E6F4EC] text-[#1E6B3C]', o: 'bg-[#FFF1E6] text-[#B4470C]', r: 'bg-[#FDECEA] text-[#B42318]', n: 'bg-[#F1F3F7] text-[#475467]' }[tone]
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold ${cls}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {children}
    </span>
  )
}

export function Notice({ kind, children }: { kind: 'ok' | 'error'; children: ReactNode }) {
  return <p role={kind === 'error' ? 'alert' : 'status'} className={`mb-4 rounded-xl p-3 text-sm ${kind === 'ok' ? 'bg-[#E6F4EC] text-[#1E6B3C]' : 'bg-[#FDECEA] text-[#B42318]'}`}>{children}</p>
}

export const personName = (u?: { first_name?: string | null; last_name?: string | null; email?: string } | null) =>
  u ? [u.first_name, u.last_name].filter(Boolean).join(' ') || u.email || '—' : '—'
