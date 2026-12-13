'use client'

import Link from 'next/link'
import { BookUser, CalendarClock, ShieldCheck } from 'lucide-react'
import { useAddresses, useBookingOptions } from '@/hooks/use-dashboard'
import type { SavedAddress } from '@/lib/api/dashboard-api'
import { naira } from './ui'

/** "Use a saved address" picker shown above the sender and receiver forms. */
export function SavedAddressPicker({ onPick, label }: { onPick: (a: SavedAddress) => void; label: string }) {
  const { data: addresses = [], isLoading } = useAddresses()
  if (isLoading) return null
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-[#E6E8EE] bg-white p-4 sm:flex-row sm:items-center">
      <span className="flex items-center gap-2 text-sm font-semibold text-[#14202E]">
        <BookUser size={18} className="text-[#3D47F2]" aria-hidden="true" /> {label}
      </span>
      {addresses.length === 0 ? (
        <span className="text-sm text-[#5B6675] sm:ml-auto">
          No saved addresses. <Link href="/wallet?tab=addresses" className="font-semibold text-[#3D47F2]">Add some</Link> to book faster.
        </span>
      ) : (
        <select
          aria-label={label}
          defaultValue=""
          onChange={(e) => {
            const a = addresses.find((x) => x.id === e.target.value)
            if (a) onPick(a)
            e.target.value = ''
          }}
          className="h-11 rounded-xl border border-[#CBD0DB] bg-white px-3 text-sm text-[#14202E] sm:ml-auto sm:min-w-[280px]"
        >
          <option value="" disabled>Choose from your address book</option>
          {addresses.map((a) => (
            <option key={a.id} value={a.id}>{a.label} · {a.address}</option>
          ))}
        </select>
      )}
    </div>
  )
}

export interface BookingExtrasValue {
  pickupDate: string
  pickupWindow: string
  pickupInstructions: string
  insured: boolean
}

export const EMPTY_EXTRAS: BookingExtrasValue = { pickupDate: '', pickupWindow: '', pickupInstructions: '', insured: false }

const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

const dayLabel = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

/** Insurance fee worked out the same way as the backend; null when it can't be offered. */
export function useInsuranceFee(declaredValue: string, currency: string, ngnPerUsd?: number) {
  const { data } = useBookingOptions()
  const ins = data?.insurance
  const value = parseFloat(declaredValue)
  if (!ins || !ins.is_enabled) return { available: false as const, reason: 'Insurance is not available right now.' }
  if (!Number.isFinite(value) || value <= 0) return { available: false as const, reason: 'Enter the declared value of the contents (below) to insure this parcel.' }
  const cur = (currency || 'NGN').toUpperCase()
  const valueNgn = cur === 'NGN' ? value : cur === 'USD' && ngnPerUsd ? value * ngnPerUsd : null
  if (valueNgn === null) return { available: false as const, reason: 'Insurance needs the declared value in NGN or USD.' }
  if (ins.max_declared_value && valueNgn > ins.max_declared_value) {
    return { available: false as const, reason: 'This value is above our online insurance limit. Contact us to insure it.' }
  }
  const fee = Math.round(Math.max(ins.min_fee || 0, (valueNgn * ins.rate_percent) / 100) * 100) / 100
  return { available: true as const, fee, valueNgn, ratePercent: ins.rate_percent }
}

export function BookingExtras({
  value,
  onChange,
  declaredValue,
  declaredCurrency,
  ngnPerUsd,
}: {
  value: BookingExtrasValue
  onChange: (v: BookingExtrasValue) => void
  declaredValue: string
  declaredCurrency: string
  ngnPerUsd?: number
}) {
  const { data: options } = useBookingOptions()
  const insurance = useInsuranceFee(declaredValue, declaredCurrency, ngnPerUsd)
  const today = options?.pickup.today
  const days = today ? Array.from({ length: Math.min(options!.pickup.max_days_ahead, 7) + 1 }, (_, i) => addDays(today, i)) : []
  const nowHour = new Date().getHours()
  const windowOpen = (w: string) => value.pickupDate !== today || Number(w.slice(0, 2)) - nowHour >= 2

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-[#E6E8EE] bg-white p-5" aria-labelledby="pickup-heading">
        <h3 id="pickup-heading" className="flex items-center gap-2 font-bold text-[#14202E]">
          <CalendarClock size={18} className="text-[#3D47F2]" aria-hidden="true" /> Pick-up time <span className="text-sm font-normal text-[#5B6675]">(optional)</span>
        </h3>
        <p className="mt-1 text-sm text-[#5B6675]">Choose when we should collect. Leave it empty and we&apos;ll call to arrange it.</p>
        {options ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-semibold text-[#14202E]">
              Day
              <select className="h-11 rounded-xl border border-[#CBD0DB] bg-white px-3 text-sm font-normal" value={value.pickupDate} onChange={(e) => onChange({ ...value, pickupDate: e.target.value, pickupWindow: e.target.value ? value.pickupWindow : '' })}>
                <option value="">No preference</option>
                {days.map((d, i) => <option key={d} value={d}>{i === 0 ? `Today, ${dayLabel(d)}` : i === 1 ? `Tomorrow, ${dayLabel(d)}` : dayLabel(d)}</option>)}
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-semibold text-[#14202E]">
              Time window
              <select disabled={!value.pickupDate} className="h-11 rounded-xl border border-[#CBD0DB] bg-white px-3 text-sm font-normal disabled:bg-[#F8F9FC]" value={value.pickupWindow} onChange={(e) => onChange({ ...value, pickupWindow: e.target.value })}>
                <option value="">Choose a window</option>
                {options.pickup.windows.map((w) => (
                  <option key={w} value={w} disabled={!windowOpen(w)}>{w.replace('-', ' – ')}{!windowOpen(w) ? ' (too soon)' : ''}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-semibold text-[#14202E] sm:col-span-2">
              Instructions for the rider (optional)
              <input className="h-11 rounded-xl border border-[#CBD0DB] px-3 text-sm font-normal" maxLength={500} placeholder="Gate code, landmark, who to ask for" value={value.pickupInstructions} onChange={(e) => onChange({ ...value, pickupInstructions: e.target.value })} />
            </label>
          </div>
        ) : (
          <p className="mt-3 text-sm text-[#5B6675]">Loading pick-up times…</p>
        )}
      </section>

      <section className="rounded-2xl border border-[#E6E8EE] bg-white p-5" aria-labelledby="insurance-heading">
        <h3 id="insurance-heading" className="flex items-center gap-2 font-bold text-[#14202E]">
          <ShieldCheck size={18} className="text-[#3D47F2]" aria-hidden="true" /> Insurance
        </h3>
        {insurance.available ? (
          <label className="mt-3 flex cursor-pointer items-start gap-3 text-[15px] text-[#14202E]">
            <input type="checkbox" className="mt-0.5 h-5 w-5 accent-[#3D47F2]" checked={value.insured} onChange={(e) => onChange({ ...value, insured: e.target.checked })} />
            <span>
              Insure for {naira(insurance.valueNgn)} <b>(+{naira(insurance.fee)})</b>
              <span className="block text-sm text-[#5B6675]">
                {insurance.ratePercent}% of the declared value. Covered under the insurer&apos;s policy; see section 15 of our <Link href="/terms" className="font-semibold text-[#3D47F2]">Terms</Link>.
              </span>
            </span>
          </label>
        ) : (
          <p className="mt-2 text-sm text-[#5B6675]">{insurance.reason} Without insurance our liability is limited as set out in our <Link href="/terms" className="font-semibold text-[#3D47F2]">Terms</Link>.</p>
        )}
      </section>
    </div>
  )
}
