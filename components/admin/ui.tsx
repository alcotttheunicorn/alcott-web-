'use client'

import type { ReactNode } from 'react'

export const ACARD = 'rounded-2xl border border-[#E6E8EE] bg-white'
export const AINPUT = 'h-10 w-full rounded-lg border border-[#DDE0EA] bg-white px-3 text-sm text-[#14202E] outline-none focus:border-[#3D47F2] focus:ring-2 focus:ring-[#3D47F2]/20'
export const ABTN = 'inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#3D47F2] px-4 text-sm font-bold text-white hover:bg-[#2A33D6] disabled:opacity-60'
export const ABTN_OUTLINE = 'inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[#DDE0EA] bg-white px-4 text-sm font-bold text-[#14202E] hover:border-[#3D47F2] hover:text-[#3D47F2] disabled:opacity-60'

export function AdminTitle({ title, subtitle, actions, badge }: { title: string; subtitle?: ReactNode; actions?: ReactNode; badge?: string }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-[#14202E]">
          {title}
          {badge && <span className="rounded bg-[#E5332A] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">{badge}</span>}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-[#5B6675]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Stat({ label, value, note, tone }: { label: string; value: ReactNode; note?: ReactNode; tone?: 'green' | 'orange' | 'red' }) {
  const color = tone === 'green' ? 'text-[#1E7A43]' : tone === 'orange' ? 'text-[#B4470C]' : tone === 'red' ? 'text-[#B42318]' : 'text-[#14202E]'
  const bg = tone === 'green' ? 'bg-[#F0FAF4]' : tone === 'orange' ? 'bg-[#FFF6EE]' : 'bg-white'
  return (
    <div className={`rounded-2xl border border-[#E6E8EE] p-4 ${bg}`}>
      <p className="text-sm text-[#5B6675]">{label}</p>
      <p className={`mt-1 text-2xl font-extrabold ${color}`}>{value}</p>
      {note && <p className="mt-0.5 text-xs text-[#5B6675]">{note}</p>}
    </div>
  )
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, ReactNode][] }) {
  return (
    <div role="tablist" className="inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-[#F1F3F7] p-1">
      {options.map(([k, label]) => (
        <button key={k} type="button" role="tab" aria-selected={value === k} onClick={() => onChange(k)} className={`h-8 shrink-0 rounded-lg px-3 text-sm font-semibold ${value === k ? 'bg-white text-[#14202E] shadow-sm' : 'text-[#5B6675]'}`}>
          {label}
        </button>
      ))}
    </div>
  )
}

export function Notice({ kind, children }: { kind: 'ok' | 'error'; children: ReactNode }) {
  return <p role={kind === 'error' ? 'alert' : 'status'} className={`mb-4 rounded-xl p-3 text-sm ${kind === 'ok' ? 'bg-[#E6F4EC] text-[#1E6B3C]' : 'bg-[#FDECEA] text-[#B42318]'}`}>{children}</p>
}

export const personName = (u?: { first_name?: string | null; last_name?: string | null; email?: string } | null) =>
  u ? [u.first_name, u.last_name].filter(Boolean).join(' ') || u.email || '—' : '—'
