'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, Trash2, Upload } from 'lucide-react'
import {
  adminDeleteDocument,
  adminListDocuments,
  adminUploadDocument,
  apiErrorMessage,
  DOCUMENT_TYPE_LABELS,
  type DocumentType,
} from '@/lib/api/dashboard-api'

const TYPES = Object.keys(DOCUMENT_TYPE_LABELS).filter((t) => t !== 'RECEIPT') as DocumentType[]

/** Upload and manage the documents a customer sees for one shipment or freight quote. */
export function CustomerDocumentsPanel({ shipmentId, freightQuoteId }: { shipmentId?: string; freightQuoteId?: string }) {
  const qc = useQueryClient()
  const key = ['admin', 'documents', shipmentId ?? '', freightQuoteId ?? '']
  const { data: docs = [], isLoading } = useQuery({
    queryKey: key,
    queryFn: () => adminListDocuments({ shipment_id: shipmentId, freight_quote_id: freightQuoteId }),
  })
  const [type, setType] = useState<DocumentType>('INVOICE')
  const [title, setTitle] = useState('')
  const [reference, setReference] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')

  const upload = useMutation({
    mutationFn: () => {
      const form = new FormData()
      form.append('file', file as File)
      form.append('type', type)
      form.append('title', title.trim() || DOCUMENT_TYPE_LABELS[type])
      if (reference.trim()) form.append('reference', reference.trim())
      if (shipmentId) form.append('shipment_id', shipmentId)
      if (freightQuoteId) form.append('freight_quote_id', freightQuoteId)
      return adminUploadDocument(form)
    },
    onSuccess: () => {
      setTitle('')
      setReference('')
      setFile(null)
      qc.invalidateQueries({ queryKey: key })
    },
    onError: (err) => setError(apiErrorMessage(err)),
  })

  const remove = useMutation({
    mutationFn: (id: string) => adminDeleteDocument(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  })

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 lg:p-5">
      <h3 className="text-sm font-bold text-gray-900">Customer documents</h3>
      <p className="mt-1 text-xs text-gray-500">The customer sees these under Wallet and documents. PDF, JPG, PNG or WEBP, up to 10 MB.</p>
      {isLoading ? (
        <p className="mt-3 text-sm text-gray-500">Loading…</p>
      ) : docs.length === 0 ? (
        <p className="mt-3 text-sm text-gray-500">No documents yet.</p>
      ) : (
        <ul className="mt-3 divide-y divide-gray-100">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="min-w-0">
                <b className="block truncate text-gray-900">{d.title}</b>
                <span className="text-xs text-gray-500">{DOCUMENT_TYPE_LABELS[d.type]}{d.reference ? ` · ${d.reference}` : ''}</span>
              </span>
              <span className="flex shrink-0 gap-1">
                <a href={d.file_url} target="_blank" rel="noopener noreferrer" className="rounded p-1.5 text-gray-500 hover:bg-gray-100" aria-label={`Open ${d.title}`}><Download size={16} /></a>
                <button type="button" onClick={() => { if (window.confirm(`Delete ${d.title}? The customer will no longer see it.`)) remove.mutate(d.id) }} className="rounded p-1.5 text-gray-500 hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${d.title}`}><Trash2 size={16} /></button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <form
        className="mt-4 grid gap-2 border-t border-gray-100 pt-4 sm:grid-cols-2"
        onSubmit={(e) => { e.preventDefault(); setError(''); if (!file) { setError('Choose a file'); return } upload.mutate() }}
      >
        <select value={type} onChange={(e) => setType(e.target.value as DocumentType)} className="h-10 rounded-lg border border-gray-200 px-2 text-sm" aria-label="Document type">
          {TYPES.map((t) => <option key={t} value={t}>{DOCUMENT_TYPE_LABELS[t]}</option>)}
        </select>
        <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Reference (invoice no., AWB…)" className="h-10 rounded-lg border border-gray-200 px-3 text-sm" />
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`Title (default: ${DOCUMENT_TYPE_LABELS[type]})`} className="h-10 rounded-lg border border-gray-200 px-3 text-sm sm:col-span-2" />
        <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm sm:col-span-2" aria-label="File" />
        {error && <p role="alert" className="text-sm text-red-600 sm:col-span-2">{error}</p>}
        <button type="submit" disabled={upload.isPending} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#4043FF] px-4 text-sm font-semibold text-white hover:bg-[#3333CC] disabled:opacity-60 sm:col-span-2">
          <Upload size={16} /> {upload.isPending ? 'Uploading…' : 'Upload for customer'}
        </button>
      </form>
    </div>
  )
}
