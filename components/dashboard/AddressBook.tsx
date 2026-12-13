'use client'

import { useState } from 'react'
import { MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { LocationAutocompleteInput } from '@/components/ui/location-autocomplete-input'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useAddresses, useDeleteAddress, useSaveAddress } from '@/hooks/use-dashboard'
import { apiErrorMessage, type SavedAddress } from '@/lib/api/dashboard-api'
import { CARD, EmptyRow } from './ui'

const INPUT =
  'h-12 w-full rounded-xl border border-[#CBD0DB] bg-white px-3.5 text-[15px] text-[#14202E] outline-none placeholder:text-[#8A94A6] focus:border-[#3D47F2] focus:ring-2 focus:ring-[#3D47F2]/20'

type Draft = {
  label: string
  contact_name: string
  phone_number: string
  email: string
  address: string
  city: string
  address_details: string
  zip_code: string
  is_default: boolean
}

const EMPTY: Draft = { label: '', contact_name: '', phone_number: '', email: '', address: '', city: '', address_details: '', zip_code: '', is_default: false }

function cityFrom(address: string) {
  const parts = address.split(',').map((p) => p.trim()).filter(Boolean)
  if (parts.length >= 3) return parts[parts.length - 3] || parts[0]
  return parts[0] || ''
}

export function AddressForm({ initial, onDone }: { initial?: SavedAddress | null; onDone: () => void }) {
  const save = useSaveAddress()
  const [draft, setDraft] = useState<Draft>(
    initial
      ? {
          label: initial.label,
          contact_name: initial.contact_name,
          phone_number: initial.phone_number,
          email: initial.email ?? '',
          address: initial.address,
          city: initial.city,
          address_details: initial.address_details ?? '',
          zip_code: initial.zip_code ?? '',
          is_default: initial.is_default,
        }
      : EMPTY,
  )
  const [verified, setVerified] = useState(Boolean(initial))
  const [error, setError] = useState('')
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!verified) return setError('Pick the address from the Google suggestions.')
    for (const [field, name] of [['label', 'a label'], ['contact_name', 'a contact name'], ['phone_number', 'a phone number'], ['city', 'the city']] as const) {
      if (!draft[field].trim()) return setError(`Enter ${name}.`)
    }
    try {
      await save.mutateAsync({
        id: initial?.id,
        payload: {
          ...draft,
          email: draft.email.trim() || null,
          address_details: draft.address_details.trim() || null,
          zip_code: draft.zip_code.trim() || null,
        },
      })
      onDone()
    } catch (err) {
      setError(apiErrorMessage(err))
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-semibold text-[#14202E]">
          Label
          <input className={INPUT} placeholder="Home, Office, Tolu (UK)" value={draft.label} onChange={(e) => set({ label: e.target.value })} />
        </label>
        <label className="grid gap-1.5 text-sm font-semibold text-[#14202E]">
          Contact name
          <input className={INPUT} value={draft.contact_name} onChange={(e) => set({ contact_name: e.target.value })} />
        </label>
      </div>
      <div className="grid gap-1.5 text-sm font-semibold text-[#14202E]">
        <span>Address</span>
        <LocationAutocompleteInput
          value={draft.address}
          onChange={(value) => { set({ address: value }); setVerified(false) }}
          onSelect={(p) => { setVerified(true); set({ city: draft.city || cityFrom(p.fullText || `${p.mainText}, ${p.secondaryText}`) }) }}
          placeholder="Start typing and pick from the list"
          containerClassName="w-full"
          className={INPUT}
        />
        {verified && <span className="text-xs font-normal text-[#1E7A43]">Address verified</span>}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="grid gap-1.5 text-sm font-semibold text-[#14202E]">
          City
          <input className={INPUT} value={draft.city} onChange={(e) => set({ city: e.target.value })} />
        </label>
        <label className="grid gap-1.5 text-sm font-semibold text-[#14202E]">
          Flat, floor, landmark
          <input className={INPUT} value={draft.address_details} onChange={(e) => set({ address_details: e.target.value })} />
        </label>
        <label className="grid gap-1.5 text-sm font-semibold text-[#14202E]">
          Postcode
          <input className={INPUT} value={draft.zip_code} onChange={(e) => set({ zip_code: e.target.value })} />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-semibold text-[#14202E]">
          Phone number
          <input type="tel" className={INPUT} value={draft.phone_number} onChange={(e) => set({ phone_number: e.target.value })} />
        </label>
        <label className="grid gap-1.5 text-sm font-semibold text-[#14202E]">
          Email (optional)
          <input type="email" className={INPUT} value={draft.email} onChange={(e) => set({ email: e.target.value })} />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm text-[#3A4654]">
        <input type="checkbox" className="h-5 w-5 accent-[#3D47F2]" checked={draft.is_default} onChange={(e) => set({ is_default: e.target.checked })} />
        Use as my default pick-up address
      </label>
      {error && <p role="alert" className="text-sm text-[#E5332A]">{error}</p>}
      <button type="submit" disabled={save.isPending} className="h-12 w-full rounded-full bg-[#3D47F2] font-bold text-white hover:bg-[#2A33D6] disabled:opacity-60">
        {save.isPending ? 'Saving…' : initial ? 'Save changes' : 'Save address'}
      </button>
    </form>
  )
}

export function AddressBook() {
  const { data: addresses = [], isLoading } = useAddresses()
  const remove = useDeleteAddress()
  const save = useSaveAddress()
  const [editing, setEditing] = useState<SavedAddress | null | 'new'>(null)

  return (
    <section className={`${CARD} overflow-hidden`} aria-labelledby="address-book">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <div>
          <h2 id="address-book" className="text-lg font-bold text-[#14202E]">Address book</h2>
          <p className="text-sm text-[#5B6675]">Saved addresses fill in the booking form for you.</p>
        </div>
        <button type="button" onClick={() => setEditing('new')} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#3D47F2] px-4 text-sm font-bold text-white hover:bg-[#2A33D6]">
          <Plus size={16} aria-hidden="true" /> Add
        </button>
      </div>
      {isLoading ? (
        <EmptyRow>Loading…</EmptyRow>
      ) : addresses.length === 0 ? (
        <EmptyRow>No saved addresses yet. Add your home, office or the people you ship to often.</EmptyRow>
      ) : (
        <ul className="divide-y divide-[#EEF0F5] border-t border-[#EEF0F5]">
          {addresses.map((a) => (
            <li key={a.id} className="flex items-start gap-3 px-5 py-4">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#3D47F2]"><MapPin size={17} aria-hidden="true" /></span>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-[#14202E]">
                  {a.label}
                  {a.is_default && <span className="ml-2 rounded-full bg-[#EEF0FF] px-2 py-0.5 text-[11px] font-bold text-[#3D47F2]">Default</span>}
                </p>
                <p className="truncate text-sm text-[#3A4654]">{a.address}</p>
                <p className="text-xs text-[#5B6675]">{a.contact_name} · {a.phone_number}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                {!a.is_default && (
                  <button type="button" title="Make default" aria-label={`Make ${a.label} the default`} onClick={() => save.mutate({ id: a.id, payload: { is_default: true } })} className="rounded-lg p-2 text-[#5B6675] hover:bg-[#F3F5FF] hover:text-[#3D47F2]">
                    <Star size={16} />
                  </button>
                )}
                <button type="button" aria-label={`Edit ${a.label}`} onClick={() => setEditing(a)} className="rounded-lg p-2 text-[#5B6675] hover:bg-[#F3F5FF] hover:text-[#3D47F2]">
                  <Pencil size={16} />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${a.label}`}
                  onClick={() => { if (window.confirm(`Delete "${a.label}" from your address book?`)) remove.mutate(a.id) }}
                  className="rounded-lg p-2 text-[#5B6675] hover:bg-[#FDECEA] hover:text-[#B42318]"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={editing !== null} onOpenChange={(open) => { if (!open) setEditing(null) }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing === 'new' ? 'Add an address' : 'Edit address'}</DialogTitle>
          </DialogHeader>
          {editing !== null && <AddressForm initial={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>
    </section>
  )
}
