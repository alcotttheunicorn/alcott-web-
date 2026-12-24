'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, Clock3, CreditCard, Trash2 } from 'lucide-react'
import { CARD, naira } from '@/components/dashboard/ui'
import { useDiscardShipmentDraft, useShipmentDrafts } from '@/hooks/use-shipment-drafts'
import { toast } from '@/components/ui/use-toast'
import type { ShipmentData } from '@/lib/api/types'
import type { ShipmentDraftSummary } from '@/lib/api/shipment-drafts-api'

const STEP_LABEL: Record<string, string> = {
  sender: 'Sender details',
  receiver: 'Receiver details',
  package: 'Package details',
  payment: 'Payment',
  finish: 'Review',
}

const city = (value?: string | null) => (value || '').split(',')[0].trim()

export function savedAgo(iso: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

function draftRoute(d: ShipmentDraftSummary) {
  const from = city(d.sender_city)
  const to = city(d.receiver_city)
  if (from && to) return `${from} → ${to}`
  if (from) return `From ${from}`
  if (to) return `To ${to}`
  return 'New parcel'
}

function draftDetails(d: ShipmentDraftSummary) {
  return [d.receiver_name ? `to ${d.receiver_name}` : '', d.package_weight_kg ? `${d.package_weight_kg} kg` : ''].filter(Boolean).join(' · ')
}

/**
 * Bookings the customer started but did not finish: forms saved as they typed
 * (continue where they stopped) and booked shipments still waiting for payment.
 */
export function UnfinishedShipments({ unpaid = [], className = '' }: { unpaid?: ShipmentData[]; className?: string }) {
  const { data: drafts = [] } = useShipmentDrafts()
  const discard = useDiscardShipmentDraft()
  const [confirming, setConfirming] = useState<string | null>(null)

  if (!drafts.length && !unpaid.length) return null
  const total = drafts.length + unpaid.length

  const onDiscard = async (id: string) => {
    try {
      await discard.mutateAsync(id)
      toast({ title: 'Unfinished shipment discarded' })
    } catch {
      toast({ title: 'Could not discard', description: 'Please try again.' })
    } finally {
      setConfirming(null)
    }
  }

  return (
    <section className={`${CARD} overflow-hidden ${className}`} aria-labelledby="unfinished-shipments">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <div>
          <h2 id="unfinished-shipments" className="flex items-center gap-2 text-lg font-bold text-[#14202E]">
            <span className="h-5 w-1.5 rounded-full bg-[#E5332A]" aria-hidden="true" />
            Unfinished shipments
            <span className="rounded-full bg-[#FDECEA] px-2 py-0.5 text-xs font-bold text-[#E5332A]">{total}</span>
          </h2>
          <p className="mt-0.5 text-sm text-[#5B6675]">Saved as you go. Pick up where you stopped.</p>
        </div>
      </div>
      <ul className="divide-y divide-[#EEF0F5] border-t border-[#EEF0F5]">
        {drafts.map((d) => (
          <li key={d.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#3D47F2]"><Clock3 size={18} aria-hidden="true" /></span>
              <div className="min-w-0">
                <p className="truncate font-bold text-[#14202E]">{draftRoute(d)}</p>
                <p className="truncate text-sm text-[#5B6675]">
                  {[draftDetails(d), `Stopped at ${STEP_LABEL[d.step] || 'Sender details'}`, `saved ${savedAgo(d.updated_at)}`].filter(Boolean).join(' · ')}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {confirming === d.id ? (
                <>
                  <span className="text-sm text-[#5B6675]">Discard this?</span>
                  <button type="button" onClick={() => onDiscard(d.id)} disabled={discard.isPending} className="h-9 rounded-full bg-[#E5332A] px-4 text-sm font-bold text-white hover:bg-[#C9241C] disabled:opacity-60">Yes, discard</button>
                  <button type="button" onClick={() => setConfirming(null)} className="h-9 rounded-full border border-[#D5D9E2] px-4 text-sm font-semibold text-[#14202E] hover:bg-[#F7F8FB]">Keep</button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => setConfirming(d.id)} aria-label={`Discard ${draftRoute(d)}`} className="flex h-9 w-9 items-center justify-center rounded-full text-[#5B6675] hover:bg-[#FDECEA] hover:text-[#E5332A]">
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                  <Link href={`/shipment/new?draft=${d.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#3D47F2] px-4 text-sm font-bold text-white hover:bg-[#2A33D6]">
                    Continue <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </>
              )}
            </div>
          </li>
        ))}
        {unpaid.map((s) => (
          <li key={s.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDECEA] text-[#E5332A]"><CreditCard size={18} aria-hidden="true" /></span>
              <div className="min-w-0">
                <p className="truncate font-bold text-[#14202E]">
                  {city(s.sender_city || s.sender_address) || '—'} → {city(s.receiver_city || s.receiver_address) || '—'}
                </p>
                <p className="truncate text-sm text-[#5B6675]">
                  {[s.tracking_id, s.receiver_name ? `to ${s.receiver_name}` : '', 'Booked, waiting for payment', naira(Number(s.price))].filter(Boolean).join(' · ')}
                </p>
              </div>
            </div>
            <Link href={`/orders/${s.id}`} className="inline-flex h-9 shrink-0 items-center gap-1.5 self-start rounded-full bg-[#E5332A] px-4 text-sm font-bold text-white hover:bg-[#C9241C] sm:self-auto">
              Pay now <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
