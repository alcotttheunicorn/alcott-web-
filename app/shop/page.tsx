'use client'

import Link from 'next/link'
import { Suspense, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ExternalLink, Package, Search, ShieldCheck, ShoppingCart, Truck, Wallet } from 'lucide-react'
import { UserAppLayout } from '@/components/layout/UserAppLayout'
import { useAuth } from '@/hooks/use-auth'
import { errorText, shopApi, type ShopProduct, type ShopRegion } from '@/lib/api/shop-api'
import { PasteLink } from '@/components/shop/paste-link'
import { ProductCard, QuickView, STORE_INFO, ShelfSkeleton, gridFor, roughNaira, shelfStyle } from '@/components/shop/storefront'

const REGION_TABS: [ShopRegion, string][] = [
  ['US', 'United States'],
  ['UK', 'United Kingdom'],
  ['CN', 'China'],
]

const STEPS = [
  { icon: Search, title: 'Find it', text: 'Browse a store, search, or paste a link from any website.' },
  { icon: ShoppingCart, title: 'Add to cart', text: 'Pick size, colour and quantity.' },
  { icon: Wallet, title: 'Pay in naira', text: 'One total with shipping and fees.' },
  { icon: Truck, title: 'We deliver', text: 'We buy, ship, clear and deliver.' },
]

function ShopContent() {
  const router = useRouter()
  const params = useSearchParams()
  const qc = useQueryClient()
  const { isAuthenticated } = useAuth()
  const [region, setRegion] = useState<ShopRegion>((params.get('region') as ShopRegion) || 'US')
  const [store, setStore] = useState(params.get('store') || '')
  // A department name isn't something the customer typed, so the search box starts empty for it.
  const [text, setText] = useState(params.get('store') ? '' : params.get('q') || '')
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
  const deptsFor = (name: string) => (region === 'US' ? config.data?.catalogs?.[name] : undefined) ?? STORE_INFO[name]?.departments ?? null
  const departments = store ? deptsFor(store) : null
  const style = store ? shelfStyle(store) : 'market'
  const cartCount = useMemo(() => (cart.data ?? []).reduce((n, i) => n + i.quantity, 0), [cart.data])
  const rates = config.data?.rates
  const [linkParam] = useState(params.get('link') || '')
  // The store's own website, so customers can see everything it sells.
  const site = store ? (config.data?.browse_stores?.find((b) => b.name === store && b.region === region) ?? config.data?.browse_stores?.find((b) => b.name === store)) : undefined
  const siteUrl = site ? (site.region === region ? site.url : new URL(site.url).origin) : null

  useEffect(() => {
    const sp = new URLSearchParams()
    if (query) sp.set('q', query)
    if (region !== 'US') sp.set('region', region)
    if (store) sp.set('store', store)
    router.replace(`/shop${sp.toString() ? `?${sp}` : ''}`, { scroll: false })
  }, [query, region, store, router])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(''), 3500)
    return () => window.clearTimeout(t)
  }, [toast])

  // Opening a store shows its first department straight away, like a store's front page.
  const openStore = (name: string) => {
    const depts = deptsFor(name)
    const onDepartment = Boolean(store && deptsFor(store)?.includes(query))
    setStore(name)
    setPage(1)
    if (depts?.length && (!query || onDepartment)) {
      setQuery(depts[0])
      setText('')
    }
  }

  const leaveStore = () => {
    setStore('')
    setQuery('')
    setText('')
    setPage(1)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setPage(1)
    setQuery(text.trim())
  }

  const open = (item: ShopProduct) => {
    if (!isAuthenticated) {
      const back = `/shop?${new URLSearchParams({ q: query, region, ...(store ? { store } : {}) })}`
      router.push(`/lets-get-you-in?redirect=${encodeURIComponent(back)}`)
      return
    }
    setPicked(item)
  }

  const items = results.data?.items ?? []
  const storeMeta = store ? STORE_INFO[store] : null
  const searchOff = config.data && !config.data.search_enabled
  const storeBg = style === 'fashion' ? 'bg-[#F4F4F2]' : style === 'tech' ? 'bg-[#F5F5F7]' : 'border border-[#E6E8EE] bg-white'

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 pb-16 pt-4 sm:px-6 lg:pt-6">
      {/* Where you shop, your orders and your cart */}
      <div className="sticky top-0 z-30 -mx-4 mb-5 border-b border-[#E6E8EE] bg-white/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="flex items-center gap-3">
          <div role="tablist" aria-label="Where to shop" className="flex rounded-full bg-[#F1F3F7] p-1">
            {REGION_TABS.map(([code, label]) => (
              <button
                key={code}
                type="button"
                role="tab"
                aria-selected={region === code}
                onClick={() => { setRegion(code); leaveStore() }}
                className={`h-9 rounded-full px-3.5 text-sm font-semibold transition-all sm:px-4 ${region === code ? 'bg-white text-[#14202E] shadow-sm' : 'text-[#5B6675] hover:text-[#14202E]'}`}
              >
                <span className="sm:hidden">{code}</span>
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            {isAuthenticated ? (
              <Link href="/shop/orders" className="hidden h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold text-[#14202E] hover:bg-[#F1F3F7] sm:inline-flex">
                <Package size={17} aria-hidden="true" /> Orders
              </Link>
            ) : null}
            <Link href="/shop/cart" className="relative inline-flex h-10 items-center gap-2 rounded-full bg-[#14202E] px-4 text-sm font-semibold text-white hover:bg-[#3D47F2]">
              <ShoppingCart size={17} aria-hidden="true" /> Cart
              {cartCount ? <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E5332A] px-1.5 text-[11px] font-bold">{cartCount}</span> : null}
            </Link>
          </div>
        </div>
      </div>

      {store ? (
        <section aria-labelledby="store-title" className="mb-6">
          <button type="button" onClick={leaveStore} className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-[#5B6675] hover:text-[#14202E]">
            <ChevronLeft size={16} aria-hidden="true" /> All stores
          </button>
          <div className={`rounded-[28px] px-5 py-6 sm:px-8 sm:py-8 ${storeBg}`}>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 id="store-title" className={`text-[#14202E] ${style === 'fashion' ? 'text-4xl font-light uppercase tracking-[0.2em] sm:text-5xl' : 'text-3xl font-extrabold tracking-tight sm:text-4xl'}`}>{store}</h1>
                <p className="mt-1.5 text-sm text-[#5B6675]">
                  {storeMeta?.blurb ? `${storeMeta.blurb} · ` : ''}Shipped from {regionInfo?.label} · {regionInfo?.time}
                </p>
              </div>
              <form onSubmit={submit} role="search" className="flex w-full gap-2 lg:max-w-md">
                <label htmlFor="shop-q" className="sr-only">Search {store}</label>
                <div className="relative flex-1">
                  <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#5B6675]" aria-hidden="true" />
                  <input id="shop-q" value={text} onChange={(e) => setText(e.target.value)} placeholder={`Search ${store}`} className="h-12 w-full rounded-full border border-[#E6E8EE] bg-white pl-11 pr-4 text-[15px] outline-none focus:border-[#3D47F2] focus:ring-4 focus:ring-[#3D47F2]/10" />
                </div>
                <button type="submit" className="h-12 rounded-full bg-[#3D47F2] px-5 font-semibold text-white hover:bg-[#2A33D6]">Search</button>
              </form>
            </div>
            <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-white/70 p-3 ring-1 ring-[#E6E8EE] sm:flex-row sm:items-center">
              {siteUrl ? (
                <a href={siteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 flex-none items-center justify-center gap-2 rounded-full bg-[#14202E] px-5 text-sm font-semibold text-white hover:bg-[#3D47F2]">
                  See everything on {store}&apos;s website <ExternalLink size={15} aria-hidden="true" />
                </a>
              ) : null}
              <div className="min-w-0 flex-1">
                <PasteLink placeholder={`Found it on ${store}? Paste the item's link here`} rates={rates} onAdded={setToast} />
              </div>
            </div>
            {departments?.length ? (
              <nav aria-label={`${store} departments`} className="-mb-2 mt-6 flex gap-1 overflow-x-auto pb-2">
                {departments.map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-current={query === d ? 'page' : undefined}
                    onClick={() => { setQuery(d); setText(''); setPage(1) }}
                    className={`flex-none whitespace-nowrap border-b-2 px-3 py-2 transition-colors ${query === d ? 'border-[#14202E] font-bold text-[#14202E]' : 'border-transparent text-[#5B6675] hover:text-[#14202E]'} ${style === 'fashion' ? 'text-xs uppercase tracking-wider' : 'text-sm'}`}
                  >
                    {d}
                  </button>
                ))}
              </nav>
            ) : null}
          </div>
        </section>
      ) : (
        <section className="relative mb-8 overflow-hidden rounded-[32px] bg-[#4043FF] px-5 py-8 text-white sm:px-10 sm:py-12">
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/[0.07]" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 right-24 h-64 w-64 rounded-full bg-white/[0.05]" />
          <div className="relative">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/80">Shop &amp; Ship</p>
          <h1 className="mt-2 max-w-2xl text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">The world&apos;s stores, delivered to your door.</h1>
          <p className="mt-3 max-w-xl text-[15px] text-white/85">Shop {regionInfo?.label ?? 'US, UK and China'} stores and pay one naira total. We buy, ship, clear customs and deliver.</p>
          <form onSubmit={submit} role="search" className="mt-6 flex max-w-2xl gap-2">
            <label htmlFor="shop-q" className="sr-only">Search all stores</label>
            <div className="relative flex-1">
              <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#5B6675]" aria-hidden="true" />
              <input id="shop-q" value={text} onChange={(e) => setText(e.target.value)} placeholder={region === 'CN' ? 'Search Shein and AliExpress' : 'Search sneakers, iPhones, perfume…'} className="h-14 w-full rounded-full bg-white pl-12 pr-4 text-base text-[#14202E] outline-none focus:ring-4 focus:ring-white/30" />
            </div>
            <button type="submit" className="h-14 rounded-full bg-[#E5332A] px-6 font-bold text-white hover:bg-[#C82920]">Search</button>
          </form>
          {config.data?.link_enabled ? (
            <div className="mt-6 max-w-2xl border-t border-white/20 pt-5">
              <p className="mb-2 text-sm font-semibold text-white">Shopping on another website? Paste the item&apos;s link and we&apos;ll buy it for you.</p>
              <PasteLink variant="dark" rates={rates} onAdded={setToast} initialUrl={linkParam} autoRead={Boolean(linkParam)} />
            </div>
          ) : null}
          </div>
        </section>
      )}

      {searchOff ? (
        <div className="rounded-[24px] border border-[#E6E8EE] bg-white p-10 text-center">
          <p className="text-lg font-bold text-[#14202E]">Stores are coming soon</p>
          <p className="mt-1 text-sm text-[#5B6675]">Until then, message us on WhatsApp at +234 906 000 7571 with what you want to buy.</p>
        </div>
      ) : !query ? (
        <>
          <section aria-labelledby="stores-title">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <h2 id="stores-title" className="text-xl font-extrabold tracking-tight text-[#14202E]">Stores in {regionInfo?.label ?? 'the US'}</h2>
              <p className="text-xs text-[#5B6675]">Prices in {regionInfo?.currency ?? 'USD'} · {regionInfo?.time}</p>
            </div>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {stores.map((name) => {
                const s = shelfStyle(name)
                return (
                  <li key={name}>
                    <button
                      type="button"
                      onClick={() => openStore(name)}
                      className={`group flex h-32 w-full flex-col justify-between rounded-[22px] p-4 text-left transition-all hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(20,32,46,0.12)] ${s === 'fashion' ? 'bg-[#F4F4F2]' : s === 'tech' ? 'bg-[#F5F5F7]' : 'border border-[#E6E8EE] bg-white'}`}
                    >
                      <span className={`text-[#14202E] ${s === 'fashion' ? 'text-lg font-light uppercase tracking-[0.18em]' : 'text-xl font-extrabold tracking-tight'}`}>{name}</span>
                      <span>
                        <span className="block text-xs text-[#5B6675]">{STORE_INFO[name]?.blurb}</span>
                        <span className="mt-1 block text-xs font-bold text-[#3D47F2] group-hover:underline">Shop {name} →</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
          <section aria-label="How Shop & Ship works" className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, title, text: t }) => (
              <div key={title} className="flex items-start gap-3 rounded-[20px] bg-white p-4 ring-1 ring-[#E6E8EE]">
                <span className="flex h-10 w-10 flex-none items-center justify-center rounded-2xl bg-[#EEF0FF] text-[#3D47F2]"><Icon size={18} aria-hidden="true" /></span>
                <span>
                  <span className="block text-sm font-bold text-[#14202E]">{title}</span>
                  <span className="block text-xs text-[#5B6675]">{t}</span>
                </span>
              </div>
            ))}
          </section>
          <p className="mt-6 flex items-center gap-2 text-xs text-[#5B6675]"><ShieldCheck size={14} aria-hidden="true" /> We buy from the stores for you, so your card is never used on a foreign site.</p>
        </>
      ) : results.isLoading ? (
        <ShelfSkeleton style={style} />
      ) : results.isError ? (
        <div className="rounded-[24px] border border-[#E6E8EE] bg-white p-10 text-center text-sm text-[#B42318]" role="alert">{errorText(results.error, 'Search failed. Please try again.')}</div>
      ) : items.length === 0 ? (
        <div className="rounded-[24px] border border-[#E6E8EE] bg-white p-8 text-center sm:p-10">
          <p className="text-base font-bold text-[#14202E]">No results for “{query}”{store ? ` at ${store}` : ''}</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#5B6675]">
            {siteUrl ? `Open ${store}'s website to see everything it sells, then paste the item's link above.` : 'Try other words, or paste a link from any online store.'}
          </p>
          {siteUrl ? (
            <a href={siteUrl} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex h-12 items-center gap-2 rounded-full bg-[#14202E] px-5 text-sm font-semibold text-white hover:bg-[#3D47F2]">
              Open {store}&apos;s website <ExternalLink size={15} aria-hidden="true" />
            </a>
          ) : !store ? (
            <div className="mx-auto mt-5 max-w-xl text-left"><PasteLink rates={rates} onAdded={setToast} /></div>
          ) : null}
        </div>
      ) : (
        <>
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-bold text-[#14202E]">{departments?.includes(query) ? query : `Results for “${query}”`}</h2>
            <p className="text-xs text-[#5B6675]">{items.length} items{page > 1 ? ` · page ${page}` : ''}</p>
          </div>
          {store && results.data?.store_matched === false ? (
            <p className="mb-4 rounded-2xl bg-[#FFF1E6] px-4 py-3 text-sm text-[#B4470C]" role="status">
              No {store} results for “{query}”. Here are the same items from other {regionInfo?.label ?? ''} stores.
              {siteUrl ? <> To buy from {store} itself, <a href={siteUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline">open its website</a> and paste the item&apos;s link above.</> : null}
            </p>
          ) : null}
          <ul className={gridFor(style)}>
            {items.map((item) => (
              <li key={item.product_id}>
                <ProductCard item={item} style={style} showStore={!store || results.data?.store_matched === false} naira={roughNaira(item.price, item.currency, rates)} onOpen={() => open(item)} />
              </li>
            ))}
          </ul>
          <div className="mt-8 flex justify-center gap-2">
            {page > 1 ? <button type="button" onClick={() => setPage((p) => p - 1)} className="h-11 rounded-full border border-[#E6E8EE] bg-white px-5 text-sm font-semibold hover:bg-[#F1F3F7]">Previous</button> : null}
            {items.length >= 16 && page < 5 ? <button type="button" onClick={() => setPage((p) => p + 1)} className="h-11 rounded-full bg-[#14202E] px-5 text-sm font-semibold text-white hover:bg-[#3D47F2]">More items</button> : null}
          </div>
        </>
      )}

      {picked ? (
        <QuickView
          item={picked}
          naira={roughNaira(picked.price, picked.currency, rates)}
          onClose={() => setPicked(null)}
          onAdd={async (qty, note) => {
            try {
              await shopApi.add({ region, product_id: picked.product_id, quantity: qty, note: note || undefined })
            } catch (e) {
              throw new Error(errorText(e, "Couldn't add this item. Please try again."))
            }
            setPicked(null)
            setToast('Added to your cart')
            qc.invalidateQueries({ queryKey: ['shop', 'cart'] })
          }}
        />
      ) : null}
      {toast ? (
        <div className="fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-[#14202E] py-2.5 pl-5 pr-2.5 text-sm font-semibold text-white shadow-xl lg:bottom-8" role="status">
          {toast}
          <Link href="/shop/cart" className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#14202E]">View cart</Link>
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
