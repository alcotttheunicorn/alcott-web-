'use client'

import Link from 'next/link'
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Barcode } from '@/components/admin/ShipmentLabel'
import { hubApi } from '@/lib/api/hub-api'

/** 4×6 shelf labels for parcels in the hub: big shelf code, customer, and a barcode of the reference. */
function ShelfLabels() {
  const params = useSearchParams()
  const ids = new Set((params.get('ids') || '').split(',').filter(Boolean))
  const { data, isLoading } = useQuery({ queryKey: ['admin', 'hub', 'parcels', 'print'], queryFn: () => hubApi.parcels({}) })
  const parcels = (data ?? []).filter((p) => !ids.size || ids.has(p.id))

  return (
    <div className="min-h-screen bg-[#EEF0F5] p-6 print:bg-white print:p-0">
      <style>{'@page { size: 4in 6in; margin: 0 } @media print { .no-print { display: none !important } .shelf-label { border: 0 !important } }'}</style>
      <div className="no-print mx-auto mb-5 flex max-w-xl flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <div>
          <p className="font-bold text-[#14202E]">{isLoading ? 'Loading…' : `${parcels.length} shelf label${parcels.length === 1 ? '' : 's'}`}</p>
          <p className="text-sm text-[#5B6675]">Printer paper 4 × 6 in, margins none, scale 100%.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/hub" className="inline-flex h-10 items-center rounded-[10px] border border-[#D5D9E2] bg-white px-4 text-sm font-semibold">Back</Link>
          <button type="button" disabled={!parcels.length} onClick={() => window.print()} className="inline-flex h-10 items-center rounded-[10px] bg-[#3D47F2] px-4 text-sm font-semibold text-white disabled:opacity-60">Print</button>
        </div>
      </div>
      <div className="flex flex-col items-center gap-6 print:block">
        {parcels.map((p) => (
          <section key={p.id} className="shelf-label flex h-[6in] w-[4in] flex-col justify-between border border-black bg-white p-[0.2in] text-black [break-after:page]">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider">
              <span>Alcott hub · Yaba</span>
              <span>Zone {p.zone}</span>
            </div>
            <p className="text-center font-mono text-[84px] font-black leading-none">{p.shelf}</p>
            <div className="space-y-1 border-y-2 border-black py-2">
              <p className="text-[22px] font-bold leading-tight">{p.customer_name}</p>
              <p className="text-sm">{p.description || `${p.pieces} piece${p.pieces === 1 ? '' : 's'}`}{p.weight_kg ? ` · ${p.weight_kg} kg` : ''}</p>
              <p className="text-sm">In: {new Date(p.received_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · free {p.free_days} days</p>
            </div>
            <div className="flex flex-col items-center">
              <Barcode value={p.ref} height={70} maxWidthIn={3.5} />
              <p className="mt-1 font-mono text-lg font-bold tracking-widest">{p.ref}</p>
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

export default function ShelfLabelsPage() {
  return (
    <Suspense fallback={null}>
      <ShelfLabels />
    </Suspense>
  )
}
