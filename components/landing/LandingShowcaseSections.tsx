import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  Building2,
  Globe2,
  PackageCheck,
  Plane,
  ShoppingBag,
  Truck,
} from 'lucide-react'

import styles from './LandingIllustrations.module.css'

type CartProduct = {
  name: string
  description: string
  price: string
  localPrice: string
  image: 'earbuds' | 'backpack' | 'shirt'
}

const cartStores: { name: string; products: CartProduct[] }[] = [
  {
    name: 'Amazon · USA',
    products: [
      {
        name: 'Wireless earbuds with charging case',
        description: 'Black · est. 0.5 kg',
        price: '$79.99',
        localPrice: '≈ ₦108,786',
        image: 'earbuds',
      },
      {
        name: "Kids' school backpack",
        description: 'Navy · est. 0.8 kg',
        price: '$34.50',
        localPrice: '≈ ₦46,920',
        image: 'backpack',
      },
    ],
  },
  {
    name: 'ASOS · UK',
    products: [
      {
        name: 'Linen shirt',
        description: 'Size M · est. 0.4 kg',
        price: '£28.00',
        localPrice: '≈ ₦48,160',
        image: 'shirt',
      },
    ],
  },
]

function CartProductThumbnail({ image }: { image: CartProduct['image'] }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className={`h-11 w-11 shrink-0 rounded-lg ${image === 'shirt' ? 'bg-[#F3EFE7]' : 'bg-[#E5E7FF]'}`}>
      {image === 'earbuds' && (
        <>
          <rect x="14" y="26" width="36" height="24" rx="12" fill="#14202E" />
          <path d="M14 36h36" stroke="#3A4654" strokeWidth="1.5" />
          <circle cx="32" cy="43" r="1.6" fill="#7CF0A0" />
          <g fill="#2A2F3A">
            <ellipse cx="23" cy="18" rx="6" ry="5" />
            <rect x="21" y="18" width="4" height="10" rx="2" />
            <ellipse cx="41" cy="18" rx="6" ry="5" />
            <rect x="39" y="18" width="4" height="10" rx="2" />
          </g>
        </>
      )}
      {image === 'backpack' && (
        <>
          <path d="M26 14a6 6 0 0 1 12 0" fill="none" stroke="#1B2A6B" strokeWidth="3" />
          <rect x="16" y="16" width="32" height="38" rx="9" fill="#24317E" />
          <rect x="21" y="34" width="22" height="15" rx="4" fill="#3D47F2" />
          <path d="M21 39h22" stroke="#1B2A6B" strokeWidth="1.5" />
          <rect x="29" y="37" width="6" height="3" rx="1" fill="#E5332A" />
        </>
      )}
      {image === 'shirt' && (
        <>
          <path d="m24 12 8 5 8-5 12 6-4 11-6-2v27H22V27l-6 2-4-11Z" fill="#fff" stroke="#C9C0B0" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="m28 13 4 8 4-8M32 21v30" fill="none" stroke="#C9C0B0" strokeWidth="1.5" />
        </>
      )}
    </svg>
  )
}

function CartProductRow({ product }: { product: CartProduct }) {
  return (
    <div className="flex gap-2 border-t border-[#EEF1F4] p-2">
      <CartProductThumbnail image={product.image} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[10px] font-semibold text-[#14202E]">{product.name}</p>
        <p className="mt-0.5 text-[9px] text-[#5B6675]">{product.description}</p>
        <div className="mt-1 flex items-center justify-between gap-1">
          <span className="inline-flex items-center gap-1 text-[9px] text-[#5B6675]" aria-label="Quantity one">
            <span aria-hidden="true" className="rounded border border-[#CBD3DC] bg-white px-1.5 py-0.5">-</span>
            1
            <span aria-hidden="true" className="rounded border border-[#CBD3DC] bg-white px-1.5 py-0.5">+</span>
          </span>
          <span className="text-right text-[9px] leading-tight text-[#14202E]">
            <b>{product.price}</b>
            <span className="block text-[#5B6675]">{product.localPrice}</span>
          </span>
        </div>
      </div>
    </div>
  )
}

function CartPhonePreview() {
  return (
    <div className="relative flex h-[380px] w-full items-center justify-center sm:h-[460px] lg:h-[520px]">
      <div className="absolute inset-x-10 inset-y-6 rounded-[2rem] bg-[#DDE0FF] sm:inset-8" aria-hidden="true" />
      {/* Drawn at full size, then scaled down so the phone takes less room, most of all on phones */}
      <div className="relative h-[540px] w-[250px] shrink-0 rotate-[7deg] scale-[0.66] sm:scale-[0.8] lg:scale-90 overflow-hidden rounded-[2.4rem] border-[9px] border-[#14202E] bg-[#F6F7F9] shadow-2xl">
        <div className="flex h-full flex-col">
          <header className="flex h-[54px] shrink-0 items-center gap-2 bg-[#3D47F2] px-2 text-white">
            <ArrowLeft size={17} aria-hidden="true" />
            <b className="flex-1 text-sm">Your cart</b>
            <span className="text-[9px] text-[#DDE0FF]">3 items · 2 stores</span>
          </header>
          <main className="min-h-0 flex-1 overflow-hidden px-2 py-2">
            <div className="space-y-2">
              {cartStores.map((store) => (
                <section key={store.name} className="overflow-hidden rounded-xl border border-[#E3E7EC] bg-white">
                  <div className="flex items-center justify-between bg-[#F0F3F6] px-2 py-2">
                    <b className="text-[10px] text-[#14202E]">{store.name}</b>
                    <Link href="/shop-and-ship" className="text-[9px] font-semibold text-[#4043FF]">+ Add more</Link>
                  </div>
                  {store.products.map((product) => (
                    <CartProductRow key={product.name} product={product} />
                  ))}
                </section>
              ))}
              <Link href="/shop-and-ship" className="flex h-8 items-center justify-center rounded-lg border border-dashed border-[#9AA6B4] text-[10px] font-semibold text-[#14202E]">
                + Shop another store
              </Link>
            </div>
          </main>
          <section className="shrink-0 space-y-1.5 border-t border-[#E3E7EC] bg-white px-3 py-2.5">
            <div className="flex justify-between text-[10px] text-[#14202E]">
              <span>Items</span><b>₦203,866</b>
            </div>
            <p className="text-[8px] leading-tight text-[#5B6675]">
              US tax, shipping, duty and service fee are added next. Total est. weight 1.7 kg.
            </p>
            <Link href="/shop-and-ship" className="flex h-8 items-center justify-center rounded-lg bg-[#3D47F2] text-[10px] font-semibold text-white">
              Continue to delivery
            </Link>
          </section>
        </div>
      </div>
    </div>
  )
}

function PickupIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 300 160" className="h-full w-full rounded-xl bg-[#E5E7FF]">
      <rect x="20" y="50" width="130" height="90" fill="#fff" />
      <path d="M14 54 85 20l71 34Z" fill="#3D47F2" />
      <rect x="45" y="80" width="80" height="60" fill="#8A94A6" />
      <g stroke="#6B7587" strokeWidth="2">
        <line x1="45" y1="92" x2="125" y2="92" />
        <line x1="45" y1="104" x2="125" y2="104" />
        <line x1="45" y1="116" x2="125" y2="116" />
        <line x1="45" y1="128" x2="125" y2="128" />
      </g>
      <rect y="140" width="300" height="20" fill="#14202E" />
      <g className={styles.drive}>
        <rect x="170" y="92" width="80" height="42" fill="#E5332A" />
        <path d="M250 104h22l10 14v16h-32Z" fill="#3D47F2" />
        <circle cx="190" cy="138" r="9" fill="#14202E" />
        <circle cx="268" cy="138" r="9" fill="#14202E" />
      </g>
    </svg>
  )
}

function FreightIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 300 160" className="h-full w-full rounded-xl bg-[#DCEBFF]">
      <rect y="112" width="300" height="48" fill="#3D47F2" />
      <g className={styles.bob}>
        <path d="M70 30c40-2 90-2 120 2l16-8 6 8-22 10c-30 4-80 4-120 0Zm54 6-20 30h14l34-28Zm0-2-12-22h12l26 20Z" fill="#14202E" />
      </g>
      <g className={styles.bob} style={{ animationDelay: '1s' }}>
        <path d="M60 112h180l-14 24H74Z" fill="#2A33D6" />
        <rect x="80" y="96" width="30" height="16" fill="#E5332A" />
        <rect x="112" y="96" width="30" height="16" fill="#fff" />
        <rect x="144" y="96" width="30" height="16" fill="#8A94A6" />
        <rect x="112" y="80" width="30" height="16" fill="#E5332A" />
        <rect x="200" y="86" width="22" height="26" fill="#fff" />
      </g>
    </svg>
  )
}

function CustomsIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 300 160" className="h-full w-full rounded-xl bg-[#FDE7E5]">
      <rect x="80" y="16" width="140" height="132" rx="6" fill="#fff" />
      <g fill="#CBD0DB">
        <rect x="96" y="34" width="70" height="8" />
        <rect x="96" y="52" width="108" height="6" />
        <rect x="96" y="66" width="96" height="6" />
        <rect x="96" y="80" width="108" height="6" />
        <rect x="96" y="94" width="60" height="6" />
      </g>
      <g className={styles.stamp}>
        <rect x="110" y="102" width="112" height="36" rx="6" fill="none" stroke="#E5332A" strokeWidth="4" />
        <text x="166" y="126" textAnchor="middle" fill="#E5332A" fontFamily="Outfit, sans-serif" fontSize="15" fontWeight="800" letterSpacing="1">APPROVED</text>
      </g>
    </svg>
  )
}

function DeliveryIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 300 160" className="h-full w-full rounded-xl bg-[#E3F2E8]">
      <rect x="196" y="66" width="84" height="74" fill="#fff" />
      <path d="m188 70 50-36 50 36Z" fill="#E5332A" />
      <rect x="226" y="100" width="24" height="40" fill="#3D47F2" />
      <rect y="140" width="300" height="20" fill="#14202E" />
      <g className={styles.drive}>
        <path d="M30 100h90v36H30Z" fill="#fff" stroke="#14202E" strokeWidth="2" />
        <path d="M120 108h22l12 14v14h-34Z" fill="#3D47F2" />
        <text x="75" y="123" textAnchor="middle" fill="#3D47F2" fontFamily="Outfit, sans-serif" fontSize="13" fontWeight="800">alcott</text>
        <circle cx="50" cy="138" r="9" fill="#14202E" />
        <circle cx="136" cy="138" r="9" fill="#14202E" />
      </g>
    </svg>
  )
}

const shippingSteps = [
  {
    label: '01 · PICK-UP',
    title: 'We collect from the sender',
    description: 'From a supplier, business or home. We pick up worldwide through our own team and partners.',
    illustration: PickupIllustration,
  },
  {
    label: '02 · EXPRESS, AIR, SEA & ROAD',
    title: 'We move it the best way',
    description: 'Express, air freight, full and shared containers, RoRo and road freight, between almost any two countries.',
    illustration: FreightIllustration,
  },
  {
    label: '03 · CUSTOMS',
    title: 'We clear it at destination port',
    description: 'Export papers at origin and import clearance at destination, including Form M and PAAR for Nigeria. You see the costs before you ship.',
    illustration: CustomsIllustration,
  },
  {
    label: '04 · YOUR DOOR',
    title: 'We deliver to the receiver',
    description: 'Door delivery at the destination, wherever it is in the world. Updates on WhatsApp at every step.',
    illustration: DeliveryIllustration,
  },
]

const services = [
  {
    title: 'Door-to-door worldwide',
    description: 'Collection at origin and delivery to the door at destination, anywhere in the world, by express, air, sea or road.',
    icon: Truck,
  },
  {
    title: 'Export and import deliveries',
    description: 'We handle pick-up, international movement and last-mile delivery straight to your door.',
    icon: Plane,
    featured: true,
  },
  {
    title: 'Global freight and customs',
    description: 'Large cargo by air, sea and road worldwide, with customs documentation and clearance handled by our team.',
    icon: Globe2,
  },
  {
    title: 'Project cargo',
    description: 'Heavy, out-of-gauge and breakbulk equipment, planned end to end.',
    icon: Boxes,
  },
  {
    title: 'Shop & Ship',
    description: 'Shop US and UK stores in the app, pay in naira, and we bring it home.',
    icon: ShoppingBag,
    href: '/shop-and-ship',
  },
  {
    title: 'Partner warehouses',
    description: 'Receive, check and consolidate goods at our partner hubs abroad before they ship.',
    icon: Building2,
  },
]

export function AppDownloadSection() {
  return (
    <section className="overflow-hidden bg-white py-16 sm:py-24">
      <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:px-10">
        <div className="relative mx-auto flex min-h-[300px] w-full max-w-md items-center justify-center sm:min-h-[360px]">
          <div className="absolute h-52 w-52 rounded-full bg-[#4043FF] sm:h-72 sm:w-72" aria-hidden="true" />
          <div className="relative w-[170px] rotate-[-9deg] overflow-hidden rounded-[1.8rem] border-[7px] sm:w-[220px] sm:rounded-[2.2rem] sm:border-[9px] lg:w-[240px] border-[#14202E] bg-white shadow-2xl">
            <Image
              src="/landing-app-home.png"
              alt="Alcott mobile app dashboard"
              width={428}
              height={926}
              className="h-auto w-full"
            />
          </div>
        </div>
        <div className="flex flex-col items-start gap-5">
          <p className="text-sm font-bold tracking-[0.18em] text-[#E5332A]">THE ALCOTT APP</p>
          <h2 className="max-w-xl text-3xl font-extrabold leading-tight tracking-tight text-[#14202E] sm:text-5xl">
            Ship, track and pay from your phone.
          </h2>
          <p className="max-w-xl text-base leading-relaxed text-[#3A4654] sm:text-lg">
            Check rates, book a pick-up, shop US and UK stores and follow every shipment in one app.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/register"
              className="inline-flex h-[60px] items-center gap-3 rounded-xl bg-[#14202E] px-5 text-white transition-colors hover:bg-[#3036D6]"
            >
              <PackageCheck size={24} aria-hidden="true" />
              <span><small className="block text-[10px] tracking-wider opacity-80">READY WHEN YOU ARE</small><b className="text-lg">Create account</b></span>
            </Link>
            <Link
              href="/shop-and-ship"
              className="inline-flex h-[60px] items-center gap-3 rounded-xl bg-[#14202E] px-5 text-white transition-colors hover:bg-[#3036D6]"
            >
              <ShoppingBag size={24} aria-hidden="true" />
              <span><small className="block text-[10px] tracking-wider opacity-80">SHOP GLOBALLY</small><b className="text-lg">Shop &amp; Ship</b></span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

export function ShippingProcessSection() {
  return (
    <section className="bg-[#F5F6FA] py-16 sm:py-24">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <p className="text-sm font-bold tracking-[0.18em] text-[#E5332A]">HOW IT MOVES</p>
        <h2 className="mt-3 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight text-[#14202E] sm:text-5xl">
          Door to door, anywhere in the world.
        </h2>
        <div className="relative my-10 h-1 rounded-full bg-[#DDE0EA]" aria-hidden="true">
          <span className={`absolute left-0 top-1/2 -ml-2 h-4 w-4 -translate-y-1/2 rounded-full bg-[#E5332A] shadow-[0_0_0_6px_rgba(229,51,42,.16)] ${styles.progressDot}`} />
        </div>
        <ol className="grid gap-5 lg:grid-cols-4">
          {shippingSteps.map(({ label, title, description, illustration: Illustration }) => (
            <li
              key={label}
              className={`rounded-2xl border border-[#E6E8EE] bg-white p-5 transition-transform ${styles.chapter}`}
            >
              <div className="mb-5 aspect-[1.875]">
                <Illustration />
              </div>
              <p className="text-xs font-bold tracking-[0.1em] text-[#E5332A]">{label}</p>
              <h3 className="mt-2 text-xl font-bold text-[#14202E]">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#3A4654]">{description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function ServiceOfferingsSection() {
  return (
    <section id="services" className="bg-[#4043FF] py-16 text-white sm:py-24">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <p className="text-sm font-bold tracking-[0.18em] text-white">WHAT WE OFFER</p>
        <h2 className="mt-3 max-w-4xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
          Everything your freight needs. Under one roof.
        </h2>
        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          {services.map(({ title, description, icon: Icon, featured, href }) => {
            const content = (
              <>
                <span className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${featured ? 'bg-white/15' : 'bg-[#2A33D6]'}`}>
                  <Icon size={24} aria-hidden="true" />
                </span>
                <h3 className="text-xl font-bold">{title}</h3>
                <p className={`mt-2 flex-1 text-sm leading-relaxed ${featured ? 'text-white/85' : 'text-[#EEF0FF]'}`}>{description}</p>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold">
                  {title === 'Project cargo' ? 'Talk to us' : title === 'Shop & Ship' ? 'Start shopping' : 'Learn more'}
                  <ArrowRight size={16} aria-hidden="true" />
                </span>
              </>
            )
            const className = `flex min-h-[230px] flex-col rounded-2xl border p-6 transition-transform hover:-translate-y-1 ${featured ? 'border-[#E5332A] bg-[#E5332A]' : 'border-white/25 bg-white/10'}`

            return href ? (
              <Link key={title} href={href} className={className}>{content}</Link>
            ) : (
              <a key={title} href="#quote" className={className}>{content}</a>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export function GlobalShoppingSection() {
  return (
    <section id="shop-and-ship" className="overflow-hidden bg-[#F3F5FF] py-16 sm:py-24">
      <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:px-10">
        <div className="flex flex-col items-start gap-5">
          <p className="text-sm font-bold tracking-[0.18em] text-[#E5332A]">SHOP &amp; SHIP</p>
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-[#14202E] sm:text-5xl">
            Buy globally.<br />We&apos;ll bring it home.
          </h2>
          <p className="max-w-xl text-base leading-relaxed text-[#3A4654] sm:text-lg">
            Shop stores in the US, UK, China, Europe and beyond inside the Alcott app. We buy, consolidate, ship, clear customs and deliver to your door. One price in naira.
          </p>
          <div className="flex flex-wrap gap-2">
            {['🇺🇸 US stores', '🇬🇧 UK stores', '🇨🇳 China stores', '🇪🇺 EU stores', '🌍 Global sites', '₦ Pay in naira'].map((store) => (
              <span key={store} className={`rounded-full border px-4 py-2 text-sm font-semibold ${store.startsWith('₦') ? 'border-[#4043FF] bg-[#4043FF] text-white' : 'border-[#E6E8EE] bg-white text-[#14202E]'}`}>
                {store}
              </span>
            ))}
          </div>
          <p className="text-sm text-[#5B6675]">Amazon · Walmart · ASOS · Shein · AliExpress · Taobao · 1688 · Zara · Zalando · and more</p>
          <Link href="/shop-and-ship" className="inline-flex h-12 items-center gap-2 rounded-full bg-[#4043FF] px-6 font-bold text-white transition-colors hover:bg-[#3036D6]">
            Learn about Shop &amp; Ship <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <CartPhonePreview />
      </div>
    </section>
  )
}

const shipContainerColors = [
  ['#E5332A', '#3D47F2', '#8A94A6'],
  ['#F2F3F7', '#E5332A', '#5A62F5'],
  ['#8A94A6', '#F2F3F7', '#E5332A'],
  ['#E5332A', '#5A62F5', '#F2F3F7'],
  ['#3D47F2', '#E5332A', '#8A94A6'],
  ['#F2F3F7', '#8A94A6', '#E5332A'],
  ['#E5332A', '#F2F3F7', '#3D47F2'],
  ['#5A62F5', '#E5332A', '#F2F3F7'],
  ['#E5332A', '#8A94A6', '#E5332A'],
  ['#F2F3F7', '#3D47F2', '#8A94A6'],
]

export function PerformanceMetricsSection() {
  const metrics = [
    ['18,000+', 'Shipments delivered'],
    ['220+', 'Global destinations'],
    ['98%', 'On-time delivery rate'],
    ['5★', 'Customer rating'],
  ]

  return (
    <section className="relative isolate flex min-h-[610px] flex-col overflow-hidden bg-[#3D47F2] py-14 text-white lg:min-h-[680px] lg:py-24">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1440 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <pattern id="landing-waves" width="120" height="40" patternUnits="userSpaceOnUse">
            <path d="M0 20 Q 30 8 60 20 T 120 20" stroke="rgba(255,255,255,.08)" strokeWidth="3" fill="none" />
          </pattern>
        </defs>
        <rect className={styles.waves} width="1700" height="600" fill="url(#landing-waves)" />
        <g className={styles.shipScene}>
          <g className={styles.ship}>
            <path
              d="M200 470 C260 430 380 420 460 420h620c80 0 160 20 220 50-60 30-140 50-220 50H460c-80 0-200-10-260-50Z"
              fill="rgba(255,255,255,.18)"
              transform="translate(-60 0) scale(1.06 1.2)"
              style={{ transformOrigin: '750px 470px' }}
            />
            <path d="M300 470 C330 436 400 428 460 428H1100l80 42-80 42H460c-60 0-130-8-160-42Z" fill="#E5332A" />
            <rect x="320" y="440" width="70" height="60" rx="4" fill="#F2F3F7" />
            {shipContainerColors.map((colors, column) => (
              <g key={column}>
                {colors.map((color, row) => (
                  <rect
                    key={`${column}-${row}`}
                    x={410 + column * 66}
                    y={436 + row * 27}
                    width="62"
                    height={row === 2 ? 17 : 25}
                    fill={color}
                  />
                ))}
              </g>
            ))}
            <path d="M1100 434 1160 470 1100 506" fill="none" stroke="#2A33D6" strokeWidth="4" />
          </g>
        </g>
      </svg>
      <div className="relative mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <p className="text-center text-xs font-bold tracking-[0.16em] text-white sm:text-sm">
          TRUSTED BY BUSINESSES ACROSS AFRICA AND BEYOND
        </p>
        <h2 className="mx-auto mt-3 max-w-4xl text-center text-[34px] font-extrabold leading-tight tracking-tight lg:mt-4 lg:text-[64px]">
          You ship. We handle the rest.
        </h2>
      </div>
      <div className="relative mx-auto mt-auto grid w-full max-w-[1200px] grid-cols-2 gap-3 px-5 sm:px-8 lg:grid-cols-4 lg:gap-4 lg:px-10">
          {metrics.map(([value, label]) => (
            <div key={label} className="rounded-2xl border border-white/20 bg-white/15 p-4 backdrop-blur-sm lg:rounded-[20px] lg:p-6">
              <p className="text-[28px] font-extrabold lg:text-[40px]">{value}</p>
              <p className="mt-1 text-sm text-[#DDE0FF]">{label}</p>
            </div>
          ))}
      </div>
    </section>
  )
}

export function BusinessLogisticsSection() {
  const services = [
    { title: 'Project cargo', description: 'Plants, machinery and heavy equipment, planned end to end.', icon: Building2 },
    { title: 'Oversized (OOG) and breakbulk', description: 'Flat racks, open tops and breakbulk vessels.', icon: Boxes },
    { title: 'RoRo', description: 'Cars, trucks and self-driven machinery.', icon: Truck },
    { title: 'Dangerous goods (DG)', description: 'Chemicals, batteries and other DG, packed and declared correctly.', icon: PackageCheck },
  ]

  return (
    <section className="grid bg-[#EEF0FF] lg:min-h-[600px] lg:grid-cols-2">
      <div className="mx-auto flex w-full max-w-3xl flex-col items-start gap-5 px-5 py-16 sm:px-8 lg:py-20 lg:pl-10">
        <p className="text-sm font-bold tracking-[0.16em] text-[#E5332A]">FOR BUSINESSES · BEYOND PARCELS</p>
        <h2 className="max-w-xl text-3xl font-extrabold leading-tight tracking-tight text-[#14202E] sm:text-5xl">
          Your logistics team, without the overhead.
        </h2>
        <p className="max-w-xl text-base leading-relaxed text-[#3A4654]">
          We support businesses, manufacturers, retailers and corporate clients with end-to-end logistics, from first mile to final delivery. Our specialists keep every shipment moving.
        </p>
        <ul className="grid gap-4 lg:grid-cols-2">
          {services.map(({ title, description, icon: Icon }) => (
            <li key={title} className="flex gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#4043FF] text-white">
                <Icon size={19} aria-hidden="true" />
              </span>
              <span><b className="block text-sm text-[#14202E]">{title}</b><span className="mt-1 block text-xs leading-relaxed text-[#5B6675]">{description}</span></span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-5 pt-1">
          <a href="mailto:info@alcott.com.ng" className="inline-flex h-12 items-center gap-2 rounded-full bg-[#4043FF] px-6 font-bold text-white transition-colors hover:bg-[#3036D6]">
            Talk to our team <ArrowRight size={17} aria-hidden="true" />
          </a>
          <a href="#services" className="font-semibold text-[#4043FF] hover:underline">Explore services</a>
        </div>
      </div>
      <div className="relative min-h-[360px] overflow-hidden bg-gradient-to-b from-[#E6E8FF] via-[#A9AEFA] to-[#4043FF] sm:min-h-[480px] lg:min-h-full">
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 720 640" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Alcott container being lifted over a container yard">
          <defs>
            <pattern id="yard-corrugation" width="10" height="90" patternUnits="userSpaceOnUse">
              <rect width="3" height="90" fill="rgba(0,0,0,.14)" />
            </pattern>
            <symbol id="yard-container" viewBox="0 0 260 90">
              <rect width="260" height="90" fill="currentColor" />
              <rect width="260" height="90" fill="url(#yard-corrugation)" />
              <rect x="1" y="1" width="258" height="88" fill="none" stroke="rgba(0,0,0,.3)" strokeWidth="2" />
            </symbol>
          </defs>
          <g>
            <use href="#yard-container" x="-40" y="420" width="260" height="90" style={{ color: '#2A33D6' }} />
            <use href="#yard-container" x="220" y="420" width="260" height="90" style={{ color: '#4043FF' }} />
            <use href="#yard-container" x="480" y="420" width="260" height="90" style={{ color: '#2A33D6' }} />
            <use href="#yard-container" x="-40" y="330" width="260" height="90" style={{ color: '#4043FF' }} />
            <use href="#yard-container" x="220" y="330" width="260" height="90" style={{ color: '#E5332A' }} />
            <use href="#yard-container" x="480" y="330" width="260" height="90" style={{ color: '#4043FF' }} />
            <use href="#yard-container" x="-40" y="240" width="260" height="90" style={{ color: '#2A33D6' }} />
            <use href="#yard-container" x="480" y="240" width="260" height="90" style={{ color: '#2A33D6' }} />
            <use href="#yard-container" x="-40" y="510" width="260" height="90" style={{ color: '#4043FF' }} />
            <use href="#yard-container" x="220" y="510" width="260" height="90" style={{ color: '#2A33D6' }} />
            <use href="#yard-container" x="480" y="510" width="260" height="90" style={{ color: '#4043FF' }} />
            <rect y="600" width="720" height="40" fill="#2A33D6" />
          </g>
          <g className={styles.bob}>
            <line x1="350" y1="0" x2="350" y2="140" stroke="#14202E" strokeWidth="3" />
            <rect x="214" y="138" width="272" height="10" fill="#14202E" />
            <use href="#yard-container" x="220" y="148" width="260" height="90" style={{ color: '#E5332A' }} />
            <text x="350" y="204" textAnchor="middle" fill="white" fontFamily="Outfit, sans-serif" fontSize="26" fontWeight="800" letterSpacing="3">ALCOTT</text>
          </g>
        </svg>
      </div>
    </section>
  )
}
