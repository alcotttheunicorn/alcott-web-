'use client'

import Link from 'next/link'
import { Suspense, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, Minus, Plus, Search, ShoppingCart, Star, X } from 'lucide-react'
import { UserAppLayout } from '@/components/layout/UserAppLayout'
import { useAuth } from '@/hooks/use-auth'
import { CARD, PageHeader } from '@/components/dashboard/ui'
import { errorText, money, shopApi, type ShopProduct, type ShopRegion } from '@/lib/api/shop-api'

const REGION_TABS: [ShopRegion, string][] = [['US', 'United States'], ['UK', 'United Kingdom'], ['CN', 'China']]

function AddDialog({ item, region, onClose, onAdded }: { item: ShopProduct; region: ShopRegion; onClose: () => void; onAdded: () => void }) {
  const [qty, setQty] = useState(1)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const add = async () => {
    setBusy(true)
    setError('')
    try {
      await shopApi.add({ region, product_id: item.product_id, quantity: qty, note: note.trim() || undefined })
      onAdded()
    } catch (e) {
      setError(errorText(e, "Couldn't add this item. Please try again."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="add-title">
      <div className="w-full max-w-md rounded-t-[24px] bg-white p-5 shadow-xl sm:rounded-[24px]">
        <div className="flex items-start gap-3">
          {item.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.image} alt="" className="h-20 w-20 flex-none rounded-xl border border-[#E6E8EE] object-contain" />
          ) : null}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wide text-[#5B6675]">{item.store}</p>
            <h2 id="add-title" className="mt-0.5 line-clamp-3 text-base font-bold text-[#14202E]">{item.title}</h2>
            <p className="mt-1 text-lg font-bold text-[#3D47F2]">{money(item.price, item.currency)}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1.5 text-[#5B6675] hover:bg-[#F1F3F7]"><X size={20} /></button>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <span className="text-sm font-semibold text-[#14202E]">Quantity</span>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="One less" onClick={() => setQty((q) => Math.max(1, q - 1))} className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E6E8EE] hover:bg-[#F1F3F7]"><Minus size={16} /></button>
            <span className="w-8 text-center font-bold" aria-live="polite">{qty}</span>
            <button type="button" aria-label="One more" onClick={() => setQty((q) => Math.min(20, q + 1))} className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E6E8EE] hover:bg-[#F1F3F7]"><Plus size={16} /></button>
          </div>
        </div>

        <label className="mt-4 block text-sm font-semibold text-[#14202E]" htmlFor="add-note">Size, colour or model</label>
        <input
          id="add-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={300}
          placeholder="e.g. UK 9, black"
          className="mt-1.5 h-11 w-full rounded-xl border border-[#E6E8EE] px-3 text-sm outline-none focus:border-[#3D47F2]"
        />
        <p className="mt-1.5 text-xs text-[#5B6675]">We buy exactly what you describe here. Leave it empty if the item has no options.</p>

        {error ? <p className="mt-3 rounded-xl bg-[#FDECEA] px-3 py-2 text-sm text-[#B42318]" role="alert">{error}</p> : null}

        <button type="button" onClick={add} disabled={busy} className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#3D47F2] font-bold text-white hover:bg-[#2A33D6] disabled:opacity-60">
          {busy ? <Loader2 size={18} className="animate-spin" /> : <ShoppingCart size={18} />} Add to cart
        </button>
      </div>
    </div>
  )
}

function ShopContent() {
  const router = useRouter()
  const params = useSearchParams()
  const qc = useQueryClient()
  const { isAuthenticated } = useAuth()
  const [region, setRegion] = useState<ShopRegion>((params.get('region') as ShopRegion) || 'US')
  const [store, setStore] = useState(params.get('store') || '')
  const [text, setText] = useState(params.get('q') || '')
  const [query, setQuery] = useState(params.get('q') || '')
  const [page, setPage] = useState(1)
  const [picked, setPicked] = useState<ShopProduct | null>(null)
  const [toast, setToast] = useState('')

  const config = useQuery({ queryKey: ['shop', 'config'], queryFn: shopApi.config, staleTime: 300_000 })
  const cart = useQuery({ queryKey: ['shop', 'cart'], queryFn: shopApi.cart, enabled: isAuthenticated })
  const results = useQuery({
    queryKey: ['shop', 'search', region, store, query, page],
    queryFn: () => shopApi.search({ q: query, region, store: store || undefined, page }),
    enabled: query.trim().length >= 2 && Boolean(config.data?.search_enabled),
    staleTime: 600_000,
    retry: false,
  })

  const regionInfo = config.data?.regions.find((r) => r.code === region)
  const stores = regionInfo?.stores ?? []
  const departments = (region === 'US' && store && config.data?.catalogs?.[store]) || null
  const isCatalog = (name: string) => region === 'US' && Boolean(config.data?.catalogs?.[name])

  // Opening a store with departments shows its first department straight away.
  const openStore = (name: string) => {
    setStore(name)
    setPage(1)
    const depts = region === 'US' ? config.data?.catalogs?.[name] : null
    const onDepartment = Boolean(store && config.data?.catalogs?.[store]?.includes(query))
    if (depts?.length && (!query || onDepartment)) {
      setQuery(depts[0])
      setText('')
    }
  }
  const cartCount = useMemo(() => (cart.data ?? []).reduce((n, i) => n + i.quantity, 0), [cart.data])

  useEffect(() => {
    const sp = new URLSearchParams()
    if (query) sp.set('q', query)
    if (region !== 'US') sp.set('region', region)
    if (store) sp.set('store', store)
    router.replace(`/shop${sp.toString() ? `?${sp}` : ''}`, { scroll: false })
  }, [query, region, store, router])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(''), 3000)
    return () => window.clearTimeout(t)
  }, [toast])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setPage(1)
    setQuery(text.trim())
  }

  const choose = (item: ShopProduct) => {
    if (!isAuthenticated) {
      const back = `/shop?${new URLSearchParams({ q: query, region, ...(store ? { store } : {}) })}`
      router.push(`/lets-get-you-in?redirect=${encodeURIComponent(back)}`)
      return
    }
    setPicked(item)
  }

  const items = results.data?.items ?? []

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-5 px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader
        title="Shop & Ship"
        subtitle="Search stores in the US, UK and China. We buy for you and deliver to your door, priced in naira."
        actions={
          <div className="flex gap-2 self-start">
            {isAuthenticated ? (
              <Link href="/shop/orders" className="inline-flex h-11 items-center rounded-full border border-[#E6E8EE] bg-white px-4 text-sm font-bold text-[#14202E] hover:bg-[#F1F3F7]">My orders</Link>
            ) : null}
            <Link href="/shop/cart" className="relative inline-flex h-11 items-center gap-2 rounded-full bg-[#3D47F2] px-5 text-sm font-bold text-white hover:bg-[#2A33D6]">
              <ShoppingCart size={18} aria-hidden="true" /> Cart
              {cartCount ? <span className="ml-1 rounded-full bg-white px-2 text-xs text-[#3D47F2]">{cartCount}</span> : null}
            </Link>
          </div>
        }
      />

      <section className={`${CARD} space-y-4 p-4 sm:p-5`}>
        <div role="tablist" aria-label="Where to shop" className="flex flex-wrap gap-2">
          {REGION_TABS.map(([code, label]) => (
            <button
              key={code}
              type="button"
              role="tab"
              aria-selected={region === code}
              onClick={() => { setRegion(code); setStore(''); setPage(1) }}
              className={`h-10 rounded-full px-4 text-sm font-bold ${region === code ? 'bg-[#14202E] text-white' : 'bg-[#F1F3F7] text-[#14202E] hover:bg-[#E6E8EE]'}`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="flex gap-2" role="search">
          <label htmlFor="shop-q" className="sr-only">Search for an item</label>
          <div className="relative flex-1">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5B6675]" aria-hidden="true" />
            <input
              id="shop-q"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={store ? `Search ${store}` : region === 'CN' ? 'Search Shein and AliExpress' : 'Search sneakers, phones, perfume…'}
              className="h-12 w-full rounded-full border border-[#E6E8EE] pl-10 pr-4 text-[15px] outline-none focus:border-[#3D47F2]"
            />
          </div>
          <button type="submit" className="h-12 rounded-full bg-[#3D47F2] px-6 font-bold text-white hover:bg-[#2A33D6]">Search</button>
        </form>

        {stores.length ? (
          <div className="flex flex-wrap gap-2" aria-label="Stores">
            {region !== 'CN' ? (
              <button type="button" onClick={() => { setStore(''); setPage(1) }} className={`h-8 rounded-full border px-3 text-xs font-bold ${!store ? 'border-[#3D47F2] bg-[#EEF0FF] text-[#3D47F2]' : 'border-[#E6E8EE] text-[#5B6675] hover:bg-[#F1F3F7]'}`}>All stores</button>
            ) : null}
            {stores.map((s) => {
              const on = store === s || (region === 'CN' && !store && s === 'Shein')
              return (
                <button key={s} type="button" aria-pressed={on} onClick={() => openStore(s)} className={`h-8 rounded-full border px-3 text-xs font-bold ${on ? 'border-[#3D47F2] bg-[#EEF0FF] text-[#3D47F2]' : 'border-[#E6E8EE] text-[#5B6675] hover:bg-[#F1F3F7]'}`}>
                  {s}
                </button>
              )
            })}
          </div>
        ) : null}
        {departments ? (
          <div className="border-t border-[#E6E8EE] pt-3">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#5B6675]">Shop {store} by department</p>
            <div className="flex gap-2 overflow-x-auto pb-1" aria-label={`${store} departments`}>
              {departments.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={query === d}
                  onClick={() => { setQuery(d); setText(''); setPage(1) }}
                  className={`h-9 flex-none rounded-full px-4 text-sm font-semibold ${query === d ? 'bg-[#14202E] text-white' : 'bg-[#F1F3F7] text-[#14202E] hover:bg-[#E6E8EE]'}`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {regionInfo ? <p className="text-xs text-[#5B6675]">Prices in {regionInfo.currency}. You pay in naira at checkout. {regionInfo.time} to Nigeria.</p> : null}
      </section>

      {config.data && !config.data.search_enabled ? (
        <div className={`${CARD} p-8 text-center`}>
          <p className="text-lg font-bold text-[#14202E]">Store search is coming soon</p>
          <p className="mt-1 text-sm text-[#5B6675]">Until then, message us on WhatsApp at +234 906 000 7571 with what you want to buy.</p>
        </div>
      ) : !query ? (
        <section aria-labelledby="stores-title">
          <h2 id="stores-title" className="mb-3 text-base font-bold text-[#14202E]">Shop by store</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {stores.map((name) => (
              <li key={name}>
                <button type="button" onClick={() => openStore(name)} className={`${CARD} flex h-24 w-full flex-col items-start justify-between p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[#3D47F2] hover:shadow-md`}>
                  <span className="text-lg font-extrabold text-[#14202E]">{name}</span>
                  <span className="text-xs font-semibold text-[#3D47F2]">{isCatalog(name) ? 'Browse departments' : `Search ${name}`}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : results.isLoading ? (
        <div className={`${CARD} flex items-center justify-center gap-2 p-10 text-sm text-[#5B6675]`}><Loader2 size={18} className="animate-spin" /> Searching…</div>
      ) : results.isError ? (
        <div className={`${CARD} p-8 text-center text-sm text-[#B42318]`} role="alert">{errorText(results.error, 'Search failed. Please try again.')}</div>
      ) : items.length === 0 ? (
        <div className={`${CARD} p-8 text-center text-sm text-[#5B6675]`}>No results for “{query}”{store ? ` at ${store}` : ''}. Try other words{store ? ' or all stores' : ''}.</div>
      ) : (
        <>
          {store && results.data?.catalog ? (
            <p className="text-sm font-semibold text-[#14202E]">{store} · {query}</p>
          ) : null}
          {store && results.data?.store_matched === false ? (
            <p className="rounded-2xl bg-[#FFF1E6] px-4 py-3 text-sm text-[#B4470C]" role="status">
              No {store} results for “{query}”. Here are the same items from other {regionInfo?.label ?? ''} stores.
            </p>
          ) : null}
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((item) => (
              <li key={item.product_id} className={`${CARD} flex flex-col overflow-hidden`}>
                <div className="flex aspect-square items-center justify-center bg-[#F8F9FC] p-3">
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.image} alt="" loading="lazy" className="h-full w-full object-contain" />
                  ) : null}
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#5B6675]">{item.store}</p>
                  <h3 className="mt-0.5 line-clamp-2 text-sm font-semibold text-[#14202E]">{item.title}</h3>
                  {item.rating ? (
                    <p className="mt-1 flex items-center gap-1 text-xs text-[#5B6675]"><Star size={12} className="fill-[#F5A524] text-[#F5A524]" aria-hidden="true" />{item.rating}{item.reviews ? ` (${item.reviews.toLocaleString()})` : ''}</p>
                  ) : null}
                  <p className="mt-auto pt-2 text-base font-bold text-[#14202E]">{money(item.price, item.currency)}</p>
                  <button type="button" onClick={() => choose(item)} className="mt-2 h-10 rounded-full bg-[#EEF0FF] text-sm font-bold text-[#3D47F2] hover:bg-[#3D47F2] hover:text-white">
                    Add to cart
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex justify-center gap-2">
            {page > 1 ? <button type="button" onClick={() => setPage((p) => p - 1)} className="h-10 rounded-full border border-[#E6E8EE] bg-white px-4 text-sm font-bold">Previous</button> : null}
            {items.length >= 20 && page < 5 ? <button type="button" onClick={() => setPage((p) => p + 1)} className="h-10 rounded-full border border-[#E6E8EE] bg-white px-4 text-sm font-bold">More results</button> : null}
          </div>
        </>
      )}

      {picked ? (
        <AddDialog
          item={picked}
          region={region}
          onClose={() => setPicked(null)}
          onAdded={() => {
            setPicked(null)
            setToast('Added to your cart')
            qc.invalidateQueries({ queryKey: ['shop', 'cart'] })
          }}
        />
      ) : null}
      {toast ? (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#14202E] px-5 py-2.5 text-sm font-semibold text-white shadow-lg lg:bottom-8" role="status">
          {toast} · <Link href="/shop/cart" className="underline">View cart</Link>
        </div>
      ) : null}
    </div>
  )
}

export default function ShopPage() {
  return (
    <UserAppLayout allowGuests activeNav="shop">
      <Suspense fallback={null}>
        <ShopContent />
      </Suspense>
    </UserAppLayout>
  )
}
