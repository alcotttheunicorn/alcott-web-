'use client'

import Link from 'next/link'
import { Suspense, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import { UserAppLayout } from '@/components/layout/UserAppLayout'
import { CARD, StatusPill, longDate, naira } from '@/components/dashboard/ui'
import { addClaimInfo, CLAIM_TYPE_LABEL, getMyClaim } from '@/lib/api/admin-ops-api'
import { apiErrorMessage } from '@/lib/api/dashboard-api'
import { useAuth } from '@/hooks/use-auth'
import { CLAIM_STATUS } from '@/components/dashboard/claimStatus'

function ClaimDetail() {
  const { id } = useParams<{ id: string }>()
  const params = useSearchParams()
  const qc = useQueryClient()
  const { isAuthenticated } = useAuth()
  const { data: c, isLoading } = useQuery({ queryKey: ['claims', id], queryFn: () => getMyClaim(id), enabled: isAuthenticated && !!id })
  const [message, setMessage] = useState('')
  const [photos, setPhotos] = useState<File[]>([])
  const [error, setError] = useState('')
  const send = useMutation({
    mutationFn: () => { const f = new FormData(); if (message.trim()) f.append('message', message.trim()); photos.forEach((p) => f.append('photos', p)); return addClaimInfo(id, f) },
    onSuccess: () => { setMessage(''); setPhotos([]); setError(''); qc.invalidateQueries({ queryKey: ['claims'] }) },
    onError: (e) => setError(apiErrorMessage(e)),
  })
  if (isLoading) return <p className="p-8 text-center text-[#5B6675]">Loading…</p>
  if (!c) return <p className="p-8 text-center text-[#5B6675]">Claim not found.</p>
  const st = CLAIM_STATUS[c.status]
  const open = ['NEW', 'INVESTIGATING', 'MORE_INFO'].includes(c.status)

  return (
    <div className="mx-auto w-full max-w-[760px] space-y-5 px-4 py-6 sm:px-6 lg:py-8">
      <Link href="/claims" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5B6675] hover:text-[#3D47F2]"><ArrowLeft size={16} /> Claims</Link>
      {params.get('created') === '1' && <div className="flex gap-3 rounded-2xl bg-[#E6F4EC] p-4 text-sm text-[#1E6B3C]"><CheckCircle2 size={20} className="shrink-0" /> Claim received. We&apos;ll review it and email you, usually within 7 days.</div>}
      <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-extrabold text-[#14202E]">{c.reference}</h1><StatusPill tone={st.tone}>{st.label}</StatusPill></div>
      <section className={`${CARD} p-6`}>
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div><dt className="text-[#5B6675]">Problem</dt><dd className="font-semibold">{CLAIM_TYPE_LABEL[c.type]}</dd></div>
          <div><dt className="text-[#5B6675]">Shipment</dt><dd className="font-semibold">{c.shipment?.tracking_id || c.freight_quote?.reference || '—'}</dd></div>
          <div><dt className="text-[#5B6675]">You claimed</dt><dd className="font-semibold">{naira(c.amount_claimed)}</dd></div>
          <div><dt className="text-[#5B6675]">Reported</dt><dd className="font-semibold">{longDate(c.created_at)}</dd></div>
          {c.approved_amount ? <div><dt className="text-[#5B6675]">Approved</dt><dd className="font-semibold text-[#1E7A43]">{naira(c.approved_amount)}{c.paid_at ? ` · paid ${longDate(c.paid_at)}` : ''}</dd></div> : null}
        </dl>
        {c.decision_note && <p className="mt-4 rounded-xl bg-[#F3F5FF] p-4 text-sm text-[#14202E]"><b>From Alcott:</b> {c.decision_note}</p>}
        <p className="mt-4 whitespace-pre-line text-sm text-[#3A4654]">{c.description}</p>
        {c.photos && c.photos.length > 0 && <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">{c.photos.map((p, i) => <a key={i} href={p.url} target="_blank" rel="noopener noreferrer"><img src={p.url} alt={`Photo ${i + 1}`} className="aspect-square w-full rounded-lg object-cover" /></a>)}</div>}
      </section>
      {open && (
        <form className={`${CARD} space-y-3 p-6`} onSubmit={(e) => { e.preventDefault(); setError(''); send.mutate() }}>
          <h2 className="font-bold text-[#14202E]">Add information</h2>
          <textarea rows={3} className="w-full rounded-xl border border-[#CBD0DB] p-3 text-[15px]" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="A repair estimate, receipt, or anything else that helps" aria-label="Message" />
          <input type="file" accept="image/*" multiple onChange={(e) => setPhotos(Array.from(e.target.files || []).slice(0, 5))} className="text-sm" aria-label="Photos" />
          {error && <p role="alert" className="text-sm text-[#E5332A]">{error}</p>}
          <button type="submit" disabled={send.isPending} className="h-11 rounded-full bg-[#3D47F2] px-6 text-sm font-bold text-white disabled:opacity-60">{send.isPending ? 'Sending…' : 'Send'}</button>
        </form>
      )}
    </div>
  )
}

export default function ClaimDetailPage() {
  return <UserAppLayout activeNav="claims" contentBgClass="bg-[#F6F7FB]"><Suspense fallback={null}><ClaimDetail /></Suspense></UserAppLayout>
}
