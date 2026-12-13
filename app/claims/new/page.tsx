'use client'

import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { UserAppLayout } from '@/components/layout/UserAppLayout'
import { CARD, PageHeader } from '@/components/dashboard/ui'
import { useShipments } from '@/hooks/use-shipments'
import { useFreightQuotes } from '@/hooks/use-dashboard'
import { CLAIM_TYPE_LABEL, createClaim, type ClaimType } from '@/lib/api/admin-ops-api'
import { apiErrorMessage } from '@/lib/api/dashboard-api'
import type { ShipmentData } from '@/lib/api/types'

const INPUT = 'h-12 w-full rounded-xl border border-[#CBD0DB] bg-white px-3.5 text-[15px] text-[#14202E] outline-none focus:border-[#3D47F2] focus:ring-2 focus:ring-[#3D47F2]/20'
const HINT: Record<ClaimType, string> = {
  DAMAGE: 'Tell us within 48 hours of delivery. Keep the box and packaging.',
  MISSING_ITEMS: 'Tell us within 48 hours of delivery. Keep the box and packaging.',
  LOSS: 'Tell us within 21 days of the expected delivery date.',
  DELAY: 'Our liability for delay is limited unless a delivery date was guaranteed in writing.',
  OTHER: 'Describe what happened and what you would like us to do.',
}

function NewClaim() {
  const router = useRouter()
  const params = useSearchParams()
  const qc = useQueryClient()
  const { data: shipments = [] } = useShipments({ limit: 100 })
  const { data: quotes } = useFreightQuotes('PAID')
  const eligible = (shipments as ShipmentData[]).filter((s) => ['SUBMITTED', 'ON_PROCESS', 'DELIVERED'].includes(s.status))
  const [target, setTarget] = useState(params.get('shipment') ? `s:${params.get('shipment')}` : params.get('freight') ? `q:${params.get('freight')}` : '')
  const [type, setType] = useState<ClaimType>('DAMAGE')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [photos, setPhotos] = useState<File[]>([])
  const [error, setError] = useState('')

  const submit = useMutation({
    mutationFn: () => {
      const form = new FormData()
      if (target.startsWith('s:')) form.append('shipment_id', target.slice(2))
      if (target.startsWith('q:')) form.append('freight_quote_id', target.slice(2))
      form.append('type', type)
      form.append('description', description.trim())
      form.append('amount_claimed', amount)
      photos.forEach((p) => form.append('photos', p))
      return createClaim(form)
    },
    onSuccess: (c) => { qc.invalidateQueries({ queryKey: ['claims'] }); router.push(`/claims/${c.id}?created=1`) },
    onError: (e) => setError(apiErrorMessage(e)),
  })

  return (
    <div className="mx-auto w-full max-w-[720px] space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader title="Report a problem" subtitle="We review every claim and reply by email, usually within 7 days." />
      <form className={`${CARD} space-y-4 p-6`} onSubmit={(e) => {
        e.preventDefault(); setError('')
        if (!target) return setError('Choose the shipment.')
        if (description.trim().length < 10) return setError('Describe what happened.')
        if (!(Number(amount) > 0)) return setError('Enter how much you are claiming, in naira.')
        submit.mutate()
      }}>
        <label className="grid gap-1.5 text-sm font-semibold text-[#14202E]">Shipment
          <select className={INPUT} value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="">Choose a shipment…</option>
            {eligible.map((s) => <option key={s.id} value={`s:${s.id}`}>{s.tracking_id} · {s.sender_city} → {s.receiver_city}</option>)}
            {(quotes?.data ?? []).map((q) => <option key={q.id} value={`q:${q.id}`}>{q.reference} · {q.mode === 'AIR' ? 'Air' : 'Sea'} freight</option>)}
          </select>
        </label>
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold text-[#14202E]">What happened?</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {(Object.keys(CLAIM_TYPE_LABEL) as ClaimType[]).map((t) => (
              <label key={t} className="cursor-pointer">
                <input type="radio" name="claim-type" className="peer sr-only" checked={type === t} onChange={() => setType(t)} />
                <span className="flex h-11 items-center justify-center rounded-xl border border-[#DDE0EA] text-sm font-semibold peer-checked:border-[#3D47F2] peer-checked:bg-[#EEF0FF] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-[#3D47F2]">{CLAIM_TYPE_LABEL[t]}</span>
              </label>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-[#5B6675]">{HINT[type]}</p>
        </fieldset>
        <label className="grid gap-1.5 text-sm font-semibold text-[#14202E]">Describe the problem<textarea rows={5} className={`${INPUT} h-auto py-3`} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What arrived, what was wrong, and when you noticed." /></label>
        <label className="grid gap-1.5 text-sm font-semibold text-[#14202E]">Amount you are claiming (₦)<input type="number" min="0" step="any" className={INPUT} value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
        <label className="grid gap-1.5 text-sm font-semibold text-[#14202E]">Photos of the item and packaging (up to 5)
          <input type="file" accept="image/*" multiple onChange={(e) => setPhotos(Array.from(e.target.files || []).slice(0, 5))} className="text-sm font-normal" />
        </label>
        {error && <p role="alert" className="text-sm text-[#E5332A]">{error}</p>}
        <button type="submit" disabled={submit.isPending} className="h-12 w-full rounded-full bg-[#3D47F2] font-bold text-white hover:bg-[#2A33D6] disabled:opacity-60">{submit.isPending ? 'Sending…' : 'Submit claim'}</button>
        <p className="text-xs text-[#5B6675]">Claims follow sections 16 and 17 of our Terms of use, including our liability limits.</p>
      </form>
    </div>
  )
}

export default function NewClaimPage() {
  return <UserAppLayout activeNav="claims" contentBgClass="bg-[#F6F7FB]"><Suspense fallback={null}><NewClaim /></Suspense></UserAppLayout>
}
