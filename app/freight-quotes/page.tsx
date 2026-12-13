'use client'

import Link from 'next/link'
import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Plus } from 'lucide-react'
import { UserAppLayout } from '@/components/layout/UserAppLayout'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FreightQuoteForm } from '@/components/dashboard/FreightQuoteForm'
import { useFreightQuotes } from '@/hooks/use-dashboard'
import { CARD, EmptyRow, PageHeader, StatusPill, Tabs, naira, quoteStatus, shortDate } from '@/components/dashboard/ui'

type Filter = 'all' | 'REQUESTED' | 'QUOTED' | 'PAID'

function QuotesContent() {
  const router = useRouter()
  const params = useSearchParams()
  const [filter, setFilter] = useState<Filter>('all')
  const [open, setOpen] = useState(false)
  const { data, isLoading } = useFreightQuotes(filter === 'all' ? undefined : filter)
  const quotes = data?.data ?? []

  useEffect(() => {
    if (params.get('new') === '1') setOpen(true)
  }, [params])

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader
        title="Freight quotes"
        subtitle="Air and sea cargo priced by our freight team."
        actions={
          <button type="button" onClick={() => setOpen(true)} className="inline-flex h-11 items-center gap-2 self-start rounded-full bg-[#3D47F2] px-5 text-sm font-bold text-white hover:bg-[#2A33D6]">
            <Plus size={18} aria-hidden="true" /> Request a quote
          </button>
        }
      />
      <Tabs label="Filter quotes" value={filter} onChange={setFilter} options={[['all', 'All'], ['REQUESTED', 'Being priced'], ['QUOTED', 'Ready'], ['PAID', 'Paid']]} />
      <section className={`${CARD} overflow-hidden`}>
        {isLoading ? (
          <EmptyRow>Loading…</EmptyRow>
        ) : quotes.length === 0 ? (
          <EmptyRow>
            {filter === 'all' ? 'No freight quotes yet. Request one for air or sea cargo and we will price it for you.' : 'Nothing here.'}
          </EmptyRow>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-[#F8F9FC] text-[11px] font-bold uppercase tracking-wider text-[#5B6675]">
                <tr><th className="px-5 py-2.5">Reference</th><th className="px-3 py-2.5">Route</th><th className="px-3 py-2.5">Mode</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5">Price</th><th className="px-5 py-2.5"><span className="sr-only">Open</span></th></tr>
              </thead>
              <tbody>
                {quotes.map((q) => {
                  const s = quoteStatus(q.status)
                  return (
                    <tr key={q.id} className="cursor-pointer border-t border-[#EEF0F5] hover:bg-[#F8F9FC]" onClick={() => router.push(`/freight-quotes/${q.id}`)}>
                      <td className="px-5 py-3.5"><b className="block text-[#14202E]">{q.reference}</b><span className="text-xs text-[#5B6675]">{shortDate(q.created_at)}</span></td>
                      <td className="max-w-[280px] px-3 py-3.5 text-[#3A4654]"><span className="line-clamp-2">{q.origin_address} → {q.destination_address}</span></td>
                      <td className="px-3 py-3.5 text-[#3A4654]">{q.mode === 'AIR' ? 'Air' : `Sea · ${q.load_type}`}</td>
                      <td className="px-3 py-3.5"><StatusPill tone={s.tone}>{s.label}</StatusPill></td>
                      <td className="px-3 py-3.5 font-bold text-[#14202E]">{q.quoted_amount ? naira(q.quoted_amount) : '—'}</td>
                      <td className="px-5 py-3.5 text-right"><Link href={`/freight-quotes/${q.id}`} onClick={(e) => e.stopPropagation()} className="font-bold text-[#3D47F2] hover:underline">View</Link></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o && params.get('new')) router.replace('/freight-quotes') }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader><DialogTitle>Request a freight quote</DialogTitle></DialogHeader>
          <FreightQuoteForm onCreated={(q) => { setOpen(false); router.push(`/freight-quotes/${q.id}?created=1`) }} />
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default function FreightQuotesPage() {
  return (
    <UserAppLayout activeNav="freight" contentBgClass="bg-[#F6F7FB]">
      <Suspense fallback={null}>
        <QuotesContent />
      </Suspense>
    </UserAppLayout>
  )
}
