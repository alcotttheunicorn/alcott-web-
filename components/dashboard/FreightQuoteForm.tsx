'use client'

import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { LocationAutocompleteInput } from '@/components/ui/location-autocomplete-input'
import { useRequestFreightQuote } from '@/hooks/use-dashboard'
import { apiErrorMessage, type FreightQuote } from '@/lib/api/dashboard-api'

const INPUT =
  'h-12 w-full min-w-0 rounded-xl border border-[#CBD0DB] bg-white px-3.5 text-[15px] text-[#14202E] outline-none placeholder:text-[#8A94A6] focus:border-[#3D47F2] focus:ring-2 focus:ring-[#3D47F2]/20'
const LABEL = 'grid min-w-0 gap-1.5 text-sm font-semibold text-[#14202E]'
const SELECT = `${INPUT} pr-8`

const LOAD_TYPES: [string, string][] = [
  ['LCL', 'Shared container'],
  ['20ft', 'Full container'],
  ['40ft', 'Full / high cube'],
  ['RoRo', 'Vehicles & machinery'],
]

const CARGO: [string, string][] = [
  ['general', 'General'],
  ['dangerous-goods', 'Dangerous goods (DG)'],
  ['perishable', 'Perishable'],
  ['vehicles', 'Vehicles'],
  ['machinery', 'Machinery'],
]

function Address({ label, value, ok, onChange, onOk, showError, placeholder }: {
  label: string; value: string; ok: boolean; onChange: (v: string) => void; onOk: (v: boolean) => void; showError: boolean; placeholder: string
}) {
  return (
    <div className={LABEL}>
      <span>{label}</span>
      <LocationAutocompleteInput
        value={value}
        onChange={(v) => { onChange(v); onOk(false) }}
        onSelect={() => onOk(true)}
        placeholder={placeholder}
        containerClassName="w-full"
        className={`${INPUT} ${ok ? 'pr-9' : ''} ${showError && !ok ? 'border-[#E5332A]' : ''}`}
        icon={ok ? <CheckCircle2 size={18} className="pointer-events-none absolute right-3 top-1/2 z-10 -translate-y-1/2 text-[#1E7A43]" aria-label="Address verified" /> : undefined}
      />
      {showError && !ok && <span role="alert" className="text-xs font-normal text-[#E5332A]">Pick the address from the Google suggestions.</span>}
    </div>
  )
}

export function FreightQuoteForm({ onCreated }: { onCreated: (quote: FreightQuote) => void }) {
  const request = useRequestFreightQuote()
  const [mode, setMode] = useState<'AIR' | 'SEA'>('AIR')
  const [from, setFrom] = useState('')
  const [fromOk, setFromOk] = useState(false)
  const [to, setTo] = useState('')
  const [toOk, setToOk] = useState(false)
  const [loadType, setLoadType] = useState('LCL')
  const [pieces, setPieces] = useState('1')
  const [containers, setContainers] = useState('1')
  const [weight, setWeight] = useState('')
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lb'>('kg')
  const [dims, setDims] = useState({ length: '', width: '', height: '' })
  const [dimUnit, setDimUnit] = useState<'cm' | 'in'>('cm')
  const [cargoType, setCargoType] = useState('general')
  const [description, setDescription] = useState('')
  const [includeCustoms, setIncludeCustoms] = useState(true)
  const [phone, setPhone] = useState('')
  const [tried, setTried] = useState(false)
  const [error, setError] = useState('')

  const isFcl = mode === 'SEA' && (loadType === '20ft' || loadType === '40ft')
  const n = (v: string) => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : 0)
  const f = dimUnit === 'in' ? 2.54 : 1
  const cbm = !isFcl ? (n(dims.length) * f * n(dims.width) * f * n(dims.height) * f * Math.max(1, Math.floor(n(pieces)) || 1)) / 1_000_000 : 0
  const kg = weightUnit === 'lb' ? n(weight) * 0.45359237 : n(weight)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTried(true)
    setError('')
    if (!fromOk || !toOk) return
    if (kg <= 0) return setError('Enter the total gross weight.')
    if (!isFcl && !(n(dims.length) > 0 && n(dims.width) > 0 && n(dims.height) > 0)) return setError('Enter the length, width and height of one piece.')
    try {
      const quote = await request.mutateAsync({
        mode,
        load_type: mode === 'SEA' ? loadType : undefined,
        origin_address: from,
        destination_address: to,
        pieces: isFcl ? undefined : Math.max(1, Math.floor(n(pieces)) || 1),
        containers: isFcl ? Math.max(1, Math.floor(n(containers)) || 1) : undefined,
        length: isFcl ? undefined : n(dims.length),
        width: isFcl ? undefined : n(dims.width),
        height: isFcl ? undefined : n(dims.height),
        dimension_unit: dimUnit,
        gross_weight: n(weight),
        weight_unit: weightUnit,
        cargo_type: cargoType,
        description: description.trim() || undefined,
        include_customs: includeCustoms,
        contact_phone: phone.trim() || undefined,
      })
      onCreated(quote)
    } catch (err) {
      setError(apiErrorMessage(err))
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div role="radiogroup" aria-label="Freight mode" className="grid grid-cols-2 gap-1 rounded-xl bg-[#F3F5FF] p-1">
        {(['AIR', 'SEA'] as const).map((m) => (
          <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={`h-11 rounded-lg text-sm font-bold ${mode === m ? 'bg-[#3D47F2] text-white shadow' : 'text-[#5B6675]'}`}>
            {m === 'AIR' ? 'Air freight' : 'Sea freight'}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Address label="From" value={from} ok={fromOk} onChange={setFrom} onOk={setFromOk} showError={tried} placeholder="Pick-up address" />
        <Address label="To" value={to} ok={toOk} onChange={setTo} onOk={setToOk} showError={tried} placeholder="Delivery address" />
      </div>
      {mode === 'SEA' && (
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold text-[#14202E]">Load type</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {LOAD_TYPES.map(([v, d]) => (
              <label key={v} className="cursor-pointer">
                <input type="radio" name="fq-load" value={v} checked={loadType === v} onChange={() => setLoadType(v)} className="peer sr-only" />
                <span className="flex min-h-[64px] flex-col items-center justify-center rounded-xl border border-[#DDE0EA] px-2 text-center peer-checked:border-[#3D47F2] peer-checked:bg-[#EEF0FF] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-[#3D47F2]">
                  <b className="text-sm text-[#14202E]">{v}</b>
                  <small className="text-[10px] text-[#5B6675]">{d}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="grid grid-cols-[110px_1fr] gap-3">
        {isFcl ? (
          <label className={LABEL}>Containers<input type="number" min="1" step="1" className={INPUT} value={containers} onChange={(e) => setContainers(e.target.value)} /></label>
        ) : (
          <label className={LABEL}>{mode === 'SEA' && loadType === 'RoRo' ? 'Units' : 'Pieces'}<input type="number" min="1" step="1" className={INPUT} value={pieces} onChange={(e) => setPieces(e.target.value)} /></label>
        )}
        <div className={LABEL}>
          <span>Total gross weight</span>
          <div className="grid grid-cols-[1fr_84px] gap-2">
            <input type="number" min="0" step="any" aria-label="Total gross weight" className={INPUT} value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="e.g. 250" />
            <select aria-label="Weight unit" className={SELECT} value={weightUnit} onChange={(e) => setWeightUnit(e.target.value as 'kg' | 'lb')}><option value="kg">kg</option><option value="lb">lb</option></select>
          </div>
        </div>
      </div>
      {!isFcl && (
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold text-[#14202E]">Size of one piece (length × width × height)</legend>
          <div className="grid grid-cols-[1fr_1fr_1fr_84px] gap-2">
            {(['length', 'width', 'height'] as const).map((k) => (
              <input key={k} type="number" min="0" step="any" aria-label={`${k} in ${dimUnit}`} placeholder={k[0].toUpperCase()} className={`${INPUT} text-center`} value={dims[k]} onChange={(e) => setDims({ ...dims, [k]: e.target.value })} />
            ))}
            <select aria-label="Dimension unit" className={SELECT} value={dimUnit} onChange={(e) => setDimUnit(e.target.value as 'cm' | 'in')}><option value="cm">cm</option><option value="in">in</option></select>
          </div>
          {cbm > 0 && (
            <p className="mt-1.5 text-xs text-[#5B6675]">
              {cbm.toFixed(3)} CBM in total{mode === 'AIR' ? ` · chargeable weight ${Math.max(kg, cbm * 167).toFixed(1)} kg (1 CBM = 167 kg)` : ''}
            </p>
          )}
        </fieldset>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={LABEL}>
          Cargo type
          <select className={SELECT} value={cargoType} onChange={(e) => setCargoType(e.target.value)}>
            {CARGO.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className={LABEL}>
          Phone for this request (optional)
          <input type="tel" className={INPUT} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+234…" />
        </label>
      </div>
      <label className={LABEL}>
        What are you shipping? (optional)
        <textarea rows={3} className={`${INPUT} h-auto py-3`} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. 47 transformers on pallets, commercial invoice ready" />
      </label>
      <label className="flex items-center gap-2 text-sm text-[#3A4654]">
        <input type="checkbox" className="h-5 w-5 accent-[#3D47F2]" checked={includeCustoms} onChange={(e) => setIncludeCustoms(e.target.checked)} />
        Include customs clearing and delivery
      </label>
      {error && <p role="alert" className="text-sm text-[#E5332A]">{error}</p>}
      <button type="submit" disabled={request.isPending} className="h-12 w-full rounded-full bg-[#3D47F2] font-bold text-white hover:bg-[#2A33D6] disabled:opacity-60">
        {request.isPending ? 'Sending…' : 'Get quote'}
      </button>
      <p className="text-center text-xs text-[#5B6675]">Our freight team prices your request and you&apos;ll get an email when the quote is ready.</p>
    </form>
  )
}
