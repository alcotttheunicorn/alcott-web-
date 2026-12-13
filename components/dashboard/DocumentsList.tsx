'use client'

import Link from 'next/link'
import { Download, FileText, Receipt } from 'lucide-react'
import { useDocuments } from '@/hooks/use-dashboard'
import { DOCUMENT_TYPE_LABELS } from '@/lib/api/dashboard-api'
import { CARD, EmptyRow, naira, shortDate } from './ui'

export function DocumentsList({ limit }: { limit?: number }) {
  const { data = [], isLoading, isError } = useDocuments()
  const items = limit ? data.slice(0, limit) : data

  return (
    <section className={`${CARD} overflow-hidden`} aria-labelledby="documents-heading">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <h2 id="documents-heading" className="text-lg font-bold text-[#14202E]">Documents</h2>
        <span className="text-sm text-[#5B6675]">Invoices, waybills, customs papers and receipts</span>
      </div>
      {isLoading ? (
        <EmptyRow>Loading…</EmptyRow>
      ) : isError ? (
        <EmptyRow>Couldn&apos;t load your documents. Please refresh.</EmptyRow>
      ) : items.length === 0 ? (
        <EmptyRow>No documents yet. Receipts appear here after you pay, and our team adds invoices, waybills, Form M and PAAR as your shipments move.</EmptyRow>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-[#F8F9FC] text-[11px] font-bold uppercase tracking-wider text-[#5B6675]">
              <tr><th className="px-5 py-2.5">Document</th><th className="px-3 py-2.5">For</th><th className="px-3 py-2.5">Date</th><th className="px-5 py-2.5"><span className="sr-only">Download</span></th></tr>
            </thead>
            <tbody>
              {items.map((d) => {
                const isReceipt = d.kind === 'RECEIPT'
                const Icon = isReceipt ? Receipt : FileText
                const detail = isReceipt ? [d.for, naira(d.amount)].filter(Boolean).join(' · ') : [d.reference, d.for].filter(Boolean).join(' · ')
                return (
                  <tr key={`${d.kind}-${d.id}`} className="border-t border-[#EEF0F5]">
                    <td className="px-5 py-3.5">
                      <span className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF0FF] text-[#3D47F2]"><Icon size={16} aria-hidden="true" /></span>
                        <span>
                          <b className="block text-[#14202E]">{d.title}</b>
                          {!isReceipt && <span className="text-xs text-[#5B6675]">{DOCUMENT_TYPE_LABELS[d.type]}</span>}
                        </span>
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-[#3A4654]">{detail || '—'}</td>
                    <td className="px-3 py-3.5 text-[#3A4654]">{shortDate(d.created_at)}</td>
                    <td className="px-5 py-3.5 text-right">
                      {isReceipt ? (
                        <Link href={`/receipts/${d.id}`} className="inline-flex items-center gap-1 font-bold text-[#3D47F2] hover:underline" aria-label={`Open ${d.title}`}>
                          <Download size={16} aria-hidden="true" /> Open
                        </Link>
                      ) : (
                        <a href={d.file_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-[#3D47F2] hover:underline" aria-label={`Download ${d.title}`}>
                          <Download size={16} aria-hidden="true" /> Download
                        </a>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
