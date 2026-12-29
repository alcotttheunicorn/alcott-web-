'use client'

import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronLeft, Search } from 'lucide-react'
import { ABTN, ABTN_OUTLINE, ACARD, AINPUT, Notice, Segmented } from '@/components/admin/ui'
import { naira } from '@/components/dashboard/ui'
import { apiErrorMessage } from '@/lib/api/dashboard-api'
import { getCategories } from '@/lib/api/shipment-api'
import { useProfile } from '@/hooks/use-profile'
import { adminOrdersApi, PICKUP_WINDOWS, type AdminOrderInput, type OrderCustomer } from '@/lib/api/admin-orders-api'
import { adminGetShipmentDraft, type ShipmentDraftData } from '@/lib/api/shipment-drafts-api'
import type { ShipmentContact, ShipmentPackage } from '@/lib/types/shipment-types'

const EMPTY = {
  sender_name: '', sender_phone_number: '', sender_email: '', sender_city: '', sender_address: '',
  receiver_name: '', receiver_phone_number: '', receiver_email: '', receiver_city: '', receiver_address: '',
  package_category: '', package_description: '', package_weight: '', package_length: '', package_width: '', package_height: '',
  shipment_value: '', insured: false, pickup_date: '', pickup_window: '', pickup_instructions: '',
}
type Form = typeof EMPTY

function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return <label className={`grid gap-1 text-sm font-semibold text-[#14202E] ${wide ? 'sm:col-span-2' : ''}`}>{label}{children}</label>
}

export default function AdminNewOrderPage() {
  const router = useRouter()
  const { profile } = useProfile()
  const perms = profile?.admin_permissions
  const canPrice = !perms || perms.areas.pricing === 'EDIT'

  const [q, setQ] = useState('')
  const [found, setFound] = useState<OrderCustomer[] | null>(null)
  const [customer, setCustomer] = useState<OrderCustomer | null>(null)
  const [f, setF] = useState<Form>(EMPTY)
  const [cats, setCats] = useState<{ value: string; label: string }[]>([])
  const [quote, setQuote] = useState<{ total_ngn: number; insurance_fee: number | null } | null>(null)
  const [priceMode, setPriceMode] = useState<'normal' | 'amount' | 'percent'>('normal')
  const [special, setSpecial] = useState({ price: '', percent: '', note: '' })
  const [pay, setPay] = useState<'unpaid' | 'wallet'>('unpaid')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [draft, setDraft] = useState<{ id: string; name: string } | null>(null)
  const [valueCurrency, setValueCurrency] = useState('NGN')

  // Opened from Admin → Unfinished bookings (?draft=<id>): fill the form from the customer's saved booking.
  useEffect(() => {
    let id = ''
    try { id = new URLSearchParams(window.location.search).get('draft') || '' } catch { /* ignore */ }
    if (!id) return
    let cancelled = false
    ;(async () => {
      setBusy('draft')
      try {
        const d = await adminGetShipmentDraft(id)
        if (cancelled) return
        if (d.completed_at) {
          setError('This booking has already been finished.')
          return
        }
        const s: Partial<ShipmentContact> = d.data?.sender ?? {}
        const r: Partial<ShipmentContact> = d.data?.receiver ?? {}
        const p: Partial<ShipmentPackage> = d.data?.package ?? {}
        const x: ShipmentDraftData['extras'] = d.data?.extras ?? {}
        const addr = (c: { address?: string; addressDetails?: string }) => [c.address, c.addressDetails].filter((v) => v && String(v).trim()).join(', ')
        const kg = p.weight ? (p.weightUnit === 'lb' ? Math.round(Number(p.weight) * 0.45359237 * 100) / 100 : Number(p.weight)) : null
        const cm = (v?: string) => (v ? String(p.dimensionUnit === 'in' ? Math.round(Number(v) * 2.54 * 10) / 10 : Number(v)) : '')
        const today = new Date().toISOString().slice(0, 10)
        const name = [d.user.first_name, d.user.last_name].filter(Boolean).join(' ') || d.user.email
        setF((prev) => ({
          ...prev,
          sender_name: s.name || '', sender_phone_number: s.phone || '', sender_email: s.email || '', sender_city: s.city || '', sender_address: addr(s),
          receiver_name: r.name || '', receiver_phone_number: r.phone || '', receiver_email: r.email || '', receiver_city: r.city || '', receiver_address: addr(r),
          package_category: p.category || '', package_description: p.description || '',
          package_weight: kg ? String(kg) : '', package_length: cm(p.length), package_width: cm(p.width), package_height: cm(p.height),
          shipment_value: p.declaredValue || '',
          insured: Boolean(x.insured),
          // A pick-up date that has passed is left for you to choose again.
          pickup_date: x.pickupDate && x.pickupDate >= today ? x.pickupDate : '',
          pickup_window: x.pickupDate && x.pickupDate >= today ? x.pickupWindow || '' : '',
          pickup_instructions: x.pickupInstructions || '',
        }))
        if (p.declaredValueCurrency) setValueCurrency(p.declaredValueCurrency)
        setDraft({ id: d.id, name })
        const matches = await adminOrdersApi.findCustomers(d.user.email).catch(() => [] as OrderCustomer[])
        const c = matches.find((m) => m.id === d.user_id)
        if (!cancelled && c) setCustomer(c)
      } catch (e) {
        if (!cancelled) setError(apiErrorMessage(e))
      } finally {
        if (!cancelled) setBusy('')
      }
    })()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    getCategories().then((r) => setCats((r.data || []).map((c) => ({ value: c.value, label: c.label })))).catch(() => undefined)
  }, [])

  const set = (k: keyof Form) => (e: { target: { value: string } }) => { setF({ ...f, [k]: e.target.value }); setQuote(null) }

  const search = async () => {
    setError('')
    if (q.trim().length < 2) return
    setBusy('search')
    try { setFound(await adminOrdersApi.findCustomers(q.trim())) } catch (e) { setError(apiErrorMessage(e)) } finally { setBusy('') }
  }

  const choose = (c: OrderCustomer) => {
    setCustomer(c)
    setFound(null)
    const s = c.last_sender
    setF({ ...f, sender_name: s?.sender_name || c.name, sender_phone_number: s?.sender_phone_number || c.phone_number || '', sender_email: s?.sender_email || c.email, sender_city: s?.sender_city || '', sender_address: s?.sender_address || '' })
  }

  const body = (): AdminOrderInput => ({
    user_id: customer?.id,
    sender_name: f.sender_name.trim(), sender_phone_number: f.sender_phone_number.trim(), sender_email: f.sender_email.trim(), sender_city: f.sender_city.trim(), sender_address: f.sender_address.trim(),
    receiver_name: f.receiver_name.trim(), receiver_phone_number: f.receiver_phone_number.trim(), receiver_email: f.receiver_email.trim(), receiver_city: f.receiver_city.trim(), receiver_address: f.receiver_address.trim(),
    package_category: f.package_category, package_description: f.package_description.trim() || null,
    package_weight: Number(f.package_weight), package_length: Number(f.package_length) || 0, package_width: Number(f.package_width) || 0, package_height: Number(f.package_height) || 0,
    ...(f.shipment_value ? { shipment_value: Number(f.shipment_value), shipment_value_currency: valueCurrency } : {}),
    insured: f.insured,
    ...(f.pickup_date ? { pickup_date: f.pickup_date } : {}),
    ...(f.pickup_window ? { pickup_window: f.pickup_window } : {}),
    ...(f.pickup_instructions.trim() ? { pickup_instructions: f.pickup_instructions.trim() } : {}),
  })

  const getQuote = async () => {
    setError('')
    setBusy('quote')
    try { setQuote(await adminOrdersApi.quote(body())) } catch (e) { setError(apiErrorMessage(e)) } finally { setBusy('') }
  }

  const finalPrice = !quote ? null
    : priceMode === 'amount' ? Number(special.price) || null
    : priceMode === 'percent' ? (Number(special.percent) > 0 ? Math.round(quote.total_ngn * (1 - Number(special.percent) / 100) * 100) / 100 : null)
    : quote.total_ngn

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!customer) return setError('Choose the customer this order is for')
    if (priceMode !== 'normal' && !special.note.trim()) return setError('Add a short note for the special price, e.g. "Loyalty discount"')
    setBusy('create')
    try {
      const res = await adminOrdersApi.create({
        ...body(),
        ...(priceMode === 'amount' ? { special_price: { price: Number(special.price), note: special.note.trim() } } : {}),
        ...(priceMode === 'percent' ? { special_price: { discount_percent: Number(special.percent), note: special.note.trim() } } : {}),
        pay_from_wallet: pay === 'wallet',
        ...(draft ? { draft_id: draft.id } : {}),
      })
      const msg = res.paid ? `Order booked and paid from the wallet. Tracking ID ${res.shipment.tracking_id}.` : res.payment_error || 'Order created. The customer can pay for it in their app.'
      try { window.sessionStorage.setItem('admin-order-created', msg) } catch { /* ignore */ }
      router.push(`/admin/orders/${res.shipment.id}`)
    } catch (err) {
      setError(apiErrorMessage(err))
      setBusy('')
    }
  }

  const walletShort = customer && finalPrice !== null && customer.wallet_balance < finalPrice

  return (
    <div className="p-4 lg:p-8">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/admin/orders" aria-label="Back to orders" className="flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-[#E6E8EE] bg-white"><ChevronLeft size={18} /></Link>
        <div><h1 className="text-2xl font-extrabold">Create an order for a customer</h1><p className="text-sm text-[#5B6675]">The order appears in the customer's account. They're told by notification.</p></div>
      </div>

      {draft && (
        <p role="status" className="mb-6 rounded-xl bg-[#F3F5FF] p-3 text-sm text-[#14202E]">Filled in from <b>{draft.name}</b>&apos;s unfinished booking. Check the weight, size and value, get the price, then create the order. Their unfinished booking is marked booked when you do.</p>
      )}
      {busy === 'draft' && <p className="mb-6 text-sm text-[#5B6675]">Loading the unfinished booking…</p>}
      <form onSubmit={submit} className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <div className={`${ACARD} p-5`}>
            <h2 className="mb-3 font-bold">1. Customer</h2>
            {customer ? (
              <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#F3F5FF] p-3 text-sm">
                <div className="min-w-0 flex-1"><b>{customer.name}</b><p className="text-[#5B6675]">{customer.email}{customer.phone_number ? ` · ${customer.phone_number}` : ''}</p></div>
                <span className="text-[#5B6675]">Wallet <b className="text-[#14202E]">{naira(customer.wallet_balance)}</b></span>
                <button type="button" className="font-semibold text-[#3D47F2]" onClick={() => setCustomer(null)}>Change</button>
              </div>
            ) : (
              <>
                <div className="flex gap-2">
                  <div className="relative flex-1"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A94A6]" /><input className={`${AINPUT} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); search() } }} placeholder="Name, email or phone" aria-label="Find customer" /></div>
                  <button type="button" className={ABTN_OUTLINE} disabled={busy === 'search'} onClick={search}>{busy === 'search' ? 'Searching…' : 'Find'}</button>
                </div>
                {found && (
                  <ul className="mt-3 divide-y divide-[#F3F4F7] rounded-xl border border-[#EEF0F5]">
                    {found.length ? found.map((c) => (
                      <li key={c.id}><button type="button" onClick={() => choose(c)} className="flex w-full items-center gap-3 p-3 text-left text-sm hover:bg-[#F8F9FC]"><span className="min-w-0 flex-1"><b>{c.name}</b><span className="block truncate text-[#5B6675]">{c.email}{c.phone_number ? ` · ${c.phone_number}` : ''}</span></span><span className="text-xs text-[#5B6675]">Wallet {naira(c.wallet_balance)}</span></button></li>
                    )) : <li className="p-3 text-sm text-[#5B6675]">No customer found. They need an Alcott account first.</li>}
                  </ul>
                )}
              </>
            )}
          </div>

          <div className={`${ACARD} grid gap-3 p-5 sm:grid-cols-2`}>
            <h2 className="font-bold sm:col-span-2">2. Sender (pick-up)</h2>
            <Field label="Name"><input className={AINPUT} value={f.sender_name} onChange={set('sender_name')} required /></Field>
            <Field label="Phone"><input className={AINPUT} value={f.sender_phone_number} onChange={set('sender_phone_number')} required /></Field>
            <Field label="Email"><input type="email" className={AINPUT} value={f.sender_email} onChange={set('sender_email')} required /></Field>
            <Field label="City"><input className={AINPUT} value={f.sender_city} onChange={set('sender_city')} required /></Field>
            <Field label="Full address (street, area, state, country)" wide><input className={AINPUT} value={f.sender_address} onChange={set('sender_address')} placeholder="12 Commercial Ave, Yaba, Lagos, Nigeria" required /></Field>
          </div>

          <div className={`${ACARD} grid gap-3 p-5 sm:grid-cols-2`}>
            <h2 className="font-bold sm:col-span-2">3. Receiver</h2>
            <Field label="Name"><input className={AINPUT} value={f.receiver_name} onChange={set('receiver_name')} required /></Field>
            <Field label="Phone"><input className={AINPUT} value={f.receiver_phone_number} onChange={set('receiver_phone_number')} required /></Field>
            <Field label="Email"><input type="email" className={AINPUT} value={f.receiver_email} onChange={set('receiver_email')} required /></Field>
            <Field label="City"><input className={AINPUT} value={f.receiver_city} onChange={set('receiver_city')} required /></Field>
            <Field label="Full address (street, area, state, country)" wide><input className={AINPUT} value={f.receiver_address} onChange={set('receiver_address')} required /></Field>
          </div>

          <div className={`${ACARD} grid gap-3 p-5 sm:grid-cols-2`}>
            <h2 className="font-bold sm:col-span-2">4. Package and pick-up</h2>
            <Field label="Category">
              <select className={AINPUT} value={f.package_category} onChange={set('package_category')} required>
                <option value="">Choose…</option>
                {cats.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </Field>
            <Field label="Weight (kg)"><input type="number" min="0.1" step="any" className={AINPUT} value={f.package_weight} onChange={set('package_weight')} required /></Field>
            <div className="grid grid-cols-3 gap-2 sm:col-span-2">
              <Field label="Length (cm)"><input type="number" min="0" step="any" className={AINPUT} value={f.package_length} onChange={set('package_length')} /></Field>
              <Field label="Width (cm)"><input type="number" min="0" step="any" className={AINPUT} value={f.package_width} onChange={set('package_width')} /></Field>
              <Field label="Height (cm)"><input type="number" min="0" step="any" className={AINPUT} value={f.package_height} onChange={set('package_height')} /></Field>
            </div>
            <Field label="What's in it (optional)" wide><input className={AINPUT} value={f.package_description} onChange={set('package_description')} /></Field>
            <Field label="Declared value (₦, optional)"><input type="number" min="0" step="any" className={AINPUT} value={f.shipment_value} onChange={set('shipment_value')} /></Field>
            <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold"><input type="checkbox" checked={f.insured} onChange={(e) => { setF({ ...f, insured: e.target.checked }); setQuote(null) }} className="h-4 w-4 accent-[#3D47F2]" /> Insure the package</label>
            <Field label="Pick-up date (optional)"><input type="date" className={AINPUT} value={f.pickup_date} onChange={set('pickup_date')} /></Field>
            <Field label="Pick-up time">
              <select className={AINPUT} value={f.pickup_window} onChange={set('pickup_window')}>
                <option value="">Any time</option>
                {PICKUP_WINDOWS.map((w) => <option key={w} value={w}>{w}</option>)}
              </select>
            </Field>
            <Field label="Pick-up instructions (optional)" wide><input className={AINPUT} value={f.pickup_instructions} onChange={set('pickup_instructions')} placeholder="Gate code, landmark, who to ask for" /></Field>
          </div>
        </div>

        <div className={`${ACARD} h-fit space-y-4 p-5 xl:sticky xl:top-6`}>
          <h2 className="font-bold">5. Price and payment</h2>
          <button type="button" className={`${ABTN_OUTLINE} w-full`} disabled={busy === 'quote'} onClick={getQuote}>{busy === 'quote' ? 'Pricing…' : quote ? 'Price again' : 'Get the normal price'}</button>
          {quote && (
            <div className="rounded-xl bg-[#F6F7FB] p-3 text-sm">
              <div className="flex justify-between"><span className="text-[#5B6675]">Normal price</span><b>{naira(quote.total_ngn)}</b></div>
              {quote.insurance_fee ? <p className="text-xs text-[#5B6675]">Includes insurance {naira(quote.insurance_fee)}</p> : null}
            </div>
          )}
          {canPrice ? (
            <div className="space-y-2">
              <p className="text-sm font-semibold">Price for this customer</p>
              <Segmented value={priceMode} onChange={setPriceMode} options={[['normal', 'Normal'], ['percent', '% off'], ['amount', 'Set amount']]} />
              {priceMode === 'percent' && <input type="number" min="1" max="99" step="any" className={AINPUT} value={special.percent} onChange={(e) => setSpecial({ ...special, percent: e.target.value })} placeholder="Discount %" aria-label="Discount percent" />}
              {priceMode === 'amount' && <input type="number" min="1" step="any" className={AINPUT} value={special.price} onChange={(e) => setSpecial({ ...special, price: e.target.value })} placeholder="Total the customer pays (₦)" aria-label="Special price" />}
              {priceMode !== 'normal' && <input className={AINPUT} value={special.note} onChange={(e) => setSpecial({ ...special, note: e.target.value })} placeholder='Note the customer sees, e.g. "Loyalty discount"' aria-label="Price note" maxLength={140} />}
            </div>
          ) : <p className="text-xs text-[#5B6675]">Your role creates orders at the normal price. A pricing admin can set a special price afterwards.</p>}
          {finalPrice !== null && (
            <div className="flex items-baseline justify-between border-t border-[#EEF0F5] pt-3">
              <span className="text-sm text-[#5B6675]">Customer pays</span>
              <span className="text-xl font-extrabold">{naira(finalPrice)}</span>
            </div>
          )}
          <div className="space-y-2 border-t border-[#EEF0F5] pt-3">
            <p className="text-sm font-semibold">Payment</p>
            <label className="flex items-start gap-2 text-sm"><input type="radio" name="pay" checked={pay === 'unpaid'} onChange={() => setPay('unpaid')} className="mt-1 accent-[#3D47F2]" /><span><b>Customer pays in the app</b><span className="block text-xs text-[#5B6675]">The order waits as unpaid until they pay by wallet or card.</span></span></label>
            <label className="flex items-start gap-2 text-sm"><input type="radio" name="pay" checked={pay === 'wallet'} onChange={() => setPay('wallet')} className="mt-1 accent-[#3D47F2]" /><span><b>Pay now from their wallet</b><span className="block text-xs text-[#5B6675]">Wallet: {customer ? naira(customer.wallet_balance) : 'choose a customer'}. For a bank transfer, credit their wallet first in Payments.</span></span></label>
            {pay === 'wallet' && walletShort && <p className="text-xs font-semibold text-[#B42318]">The wallet is short by {naira((finalPrice || 0) - (customer?.wallet_balance || 0))}. The order will be saved as unpaid.</p>}
          </div>
          {error && <Notice kind="error">{error}</Notice>}
          <button type="submit" className={`${ABTN} w-full`} disabled={busy === 'create' || !customer}>{busy === 'create' ? 'Creating…' : pay === 'wallet' ? 'Create and pay' : 'Create order'}</button>
        </div>
      </form>
    </div>
  )
}
