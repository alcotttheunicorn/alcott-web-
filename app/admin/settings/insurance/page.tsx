'use client'

import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { adminGetInsuranceConfig, adminUpdateInsuranceConfig, apiErrorMessage } from '@/lib/api/dashboard-api'

export default function AdminInsurancePage() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['admin', 'insurance-config'], queryFn: adminGetInsuranceConfig })
  const [enabled, setEnabled] = useState(true)
  const [rate, setRate] = useState('')
  const [minFee, setMinFee] = useState('')
  const [maxValue, setMaxValue] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!data) return
    setEnabled(data.is_enabled)
    setRate(String(data.rate_percent))
    setMinFee(String(data.min_fee))
    setMaxValue(data.max_declared_value ? String(data.max_declared_value) : '')
  }, [data])

  const save = useMutation({
    mutationFn: () => adminUpdateInsuranceConfig({ is_enabled: enabled, rate_percent: Number(rate), min_fee: Number(minFee) || 0, max_declared_value: maxValue ? Number(maxValue) : null }),
    onSuccess: () => { setMessage('Saved. New bookings use these settings.'); qc.invalidateQueries({ queryKey: ['admin', 'insurance-config'] }) },
    onError: (err) => setMessage(apiErrorMessage(err)),
  })

  return (
    <div className="p-4 lg:p-6">
      <AdminPageHeader title="INSURANCE" backHref="/admin/orders" />
      {isLoading ? (
        <p className="text-sm text-[#5B6675]">Loading…</p>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); setMessage(''); save.mutate() }} className="max-w-lg space-y-4 rounded-2xl border border-[#E6E8EE] bg-white p-5">
          <p className="text-sm text-[#5B6675]">Customers can add insurance when they book a parcel. The fee is added to the shipment price and shown before they pay.</p>
          <label className="flex items-center gap-2 text-sm font-semibold text-gray-800"><input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} /> Offer insurance at booking</label>
          <label className="grid gap-1 text-sm font-semibold text-[#3A4654]">Rate (% of declared value)<input type="number" min="0" max="100" step="0.01" value={rate} onChange={(e) => setRate(e.target.value)} className="h-10 rounded-lg border border-[#E6E8EE] px-3 text-sm font-normal" /></label>
          <label className="grid gap-1 text-sm font-semibold text-[#3A4654]">Minimum fee (₦)<input type="number" min="0" step="any" value={minFee} onChange={(e) => setMinFee(e.target.value)} className="h-10 rounded-lg border border-[#E6E8EE] px-3 text-sm font-normal" /></label>
          <label className="grid gap-1 text-sm font-semibold text-[#3A4654]">Highest declared value insurable online (₦, optional)<input type="number" min="0" step="any" value={maxValue} onChange={(e) => setMaxValue(e.target.value)} placeholder="No limit" className="h-10 rounded-lg border border-[#E6E8EE] px-3 text-sm font-normal" /></label>
          {message && <p role="status" className="text-sm text-[#3A4654]">{message}</p>}
          <button type="submit" disabled={save.isPending} className="h-10 rounded-lg bg-[#4043FF] px-5 text-sm font-semibold text-white disabled:opacity-60">{save.isPending ? 'Saving…' : 'Save'}</button>
        </form>
      )}
    </div>
  )
}
