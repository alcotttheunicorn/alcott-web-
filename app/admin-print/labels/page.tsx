'use client'

import Link from 'next/link'
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQueries } from '@tanstack/react-query'
import { getAdminShipment } from '@/lib/api/admin-api'
import { ShipmentLabel } from '@/components/admin/ShipmentLabel'
import type { ShipmentData } from '@/lib/api/types'

/**
 * Prints 4×6 labels for one or more shipments: /admin-print/labels?ids=a,b,c
 * Set the printer to 4×6 in (label printers) or print one label per page.
 */
function Labels() {
  const params = useSearchParams()
  const ids = (params.get('ids') || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 100)
  const results = useQueries({ queries: ids.map((id) => ({ queryKey: ['admin', 'label', id], queryFn: () => getAdminShipment(id).then((r) => r.data as ShipmentData) })) })
  const loading = results.some((r) => r.isLoading)
  const shipments = results.map((r) => r.data).filter(Boolean) as ShipmentData[]
  const failed = results.filter((r) => r.isError).length

  return (
    <div className="min-h-screen bg-[#EEF0F5] p-6 print:bg-white print:p-0">
      <style>{'@page { size: 4in 6in; margin: 0 } @media print { .no-print { display: none !important } .shipment-label { border: 0 !important } }'}</style>
      <div className="no-print mx-auto mb-5 flex max-w-xl flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <div>
          <p className="font-bold text-[#14202E]">{loading ? 'Loading labels…' : `${shipments.length} label${shipments.length === 1 ? '' : 's'} ready`}</p>
          <p className="text-sm text-[#5B6675]">Set the printer paper to 4 × 6 in, margins none, scale 100%.{failed ? ` ${failed} could not be loaded.` : ''}</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/orders" className="inline-flex h-10 items-center rounded-[10px] border border-[#D5D9E2] bg-white px-4 text-sm font-semibold">Back</Link>
          <button type="button" disabled={loading || !shipments.length} onClick={() => window.print()} className="inline-flex h-10 items-center rounded-[10px] bg-[#3D47F2] px-4 text-sm font-semibold text-white disabled:opacity-60">Print</button>
        </div>
      </div>
      <div className="flex flex-col items-center gap-6 print:block print:gap-0">
        {shipments.map((s) => <ShipmentLabel key={s.id} shipment={s} />)}
      </div>
    </div>
  )
}

export default function LabelsPage() {
  return (
    <Suspense fallback={null}>
      <Labels />
    </Suspense>
  )
}
