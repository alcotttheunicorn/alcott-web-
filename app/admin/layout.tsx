'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type ComponentType } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Activity, BarChart3, Clock3, PackagePlus, Printer, Bike, Boxes, Building2, CalendarClock, ClipboardList, FileCheck2, Globe2, Headphones, Hourglass,
  LayoutDashboard, LineChart, Mail, Map, Megaphone, Menu, Package, Percent, Plane, ReceiptText, Route, Scale, Search,
  Shield, ShieldCheck, ShoppingCart, SlidersHorizontal, Sparkles, Sun, Tag, Truck, UserCog, Users, Wallet, Warehouse, X, type LucideProps,
} from 'lucide-react'
import { useProfile } from '@/hooks/use-profile'
import { HeaderActions } from '@/components/layout/HeaderActions'
import type { AdminArea } from '@/lib/api/types'
import apiClient from '@/lib/api-client'
import { outfit } from './font'

type NavCounts = { orders: number; freight_quotes: number; shop: number; claims: number; support: number; email: number; late: number; ai_inbox: number }
type NavItem = { href: string; label: string; icon: ComponentType<LucideProps>; area: AdminArea; soon?: boolean; exact?: boolean; count?: keyof NavCounts }
type NavGroup = { title: string; items: NavItem[] }

const GROUPS: NavGroup[] = [
  {
    title: 'Claude AI',
    items: [
      { href: '/admin/ai/inbox', label: 'AI inbox', icon: Sparkles, area: 'mail', count: 'ai_inbox' },
      { href: '/admin/ai/brief', label: 'Daily brief', icon: Sun, area: 'orders' },
      { href: '/admin/ai/settings', label: 'AI settings', icon: SlidersHorizontal, area: 'settings' },
    ],
  },
  {
    title: 'Operations',
    items: [
      { href: '/admin/monitor', label: 'Overview', icon: LayoutDashboard, area: 'orders' },
      { href: '/admin/email', label: 'Email', icon: Mail, area: 'mail', count: 'email' },
      { href: '/admin/orders', label: 'Orders', icon: Package, area: 'orders', count: 'orders' },
      { href: '/admin/unfinished', label: 'Unfinished bookings', icon: Hourglass, area: 'orders' },
      { href: '/admin/freight-quotes', label: 'Freight RFQs', icon: Plane, area: 'orders', count: 'freight_quotes' },
      { href: '/admin/claims', label: 'Claims', icon: ShieldCheck, area: 'orders', count: 'claims' },
      { href: '/admin/shop', label: 'Shop & Ship', icon: ShoppingCart, area: 'orders', count: 'shop' },
      { href: '/admin/dispatch', label: 'Dispatch', icon: Route, area: 'dispatch' },
      { href: '/admin/live-map', label: 'Riders live map', icon: Map, area: 'dispatch' },
      { href: '/admin/riders', label: 'Riders', icon: Bike, area: 'dispatch' },
      { href: '/admin/hub?receive=1', label: 'Hub intake', icon: PackagePlus, area: 'orders' },
      { href: '/admin/hub', label: 'Hub warehouse', icon: Warehouse, area: 'orders' },
      { href: '/admin/manifests', label: 'Manifests', icon: ClipboardList, area: 'orders' },
      { href: '/admin/bookings', label: 'Bookings & labels', icon: Printer, area: 'orders' },
      { href: '/admin/promises', label: 'Delivery promises', icon: Clock3, area: 'orders', count: 'late' },
    ],
  },
  {
    title: 'Customers',
    items: [
      { href: '/admin/users', label: 'Users', icon: Users, area: 'users' },
      { href: '/admin/inbox', label: 'Support inbox', icon: Headphones, area: 'users', count: 'support' },
      { href: '/admin/rates', label: 'Rate checks', icon: Scale, area: 'users' },
      { href: '/admin/messages', label: 'Messages & promos', icon: Megaphone, area: 'users' },
      { href: '#business', label: 'Business accounts', icon: Building2, area: 'users', soon: true },
    ],
  },
  {
    title: 'Money',
    items: [
      { href: '/admin/finance', label: 'Finance', icon: LineChart, area: 'finance' },
      { href: '/admin/payments', label: 'Payments & wallets', icon: Wallet, area: 'finance' },
      { href: '/admin/rider-payouts', label: 'Rider payouts', icon: Bike, area: 'finance' },
    ],
  },
  {
    title: 'Partners',
    items: [{ href: '/admin/agents', label: 'Freight agents', icon: Globe2, area: 'orders' }],
  },
  {
    title: 'Pricing',
    items: [
      { href: '/admin/settings/pricing', label: 'Pricing overview', icon: Tag, area: 'pricing', exact: true },
      { href: '/admin/settings/pricing/zones', label: 'International zones', icon: Globe2, area: 'pricing' },
      { href: '/admin/settings/pricing/regions', label: 'Domestic regions', icon: Map, area: 'pricing' },
      { href: '/admin/settings/pricing/premise', label: 'Within a city', icon: Truck, area: 'pricing' },
      { href: '/admin/surcharges', label: 'Surcharges', icon: Percent, area: 'pricing' },
      { href: '/admin/categories', label: 'Categories', icon: Boxes, area: 'pricing' },
    ],
  },
  {
    title: 'Insights',
    items: [{ href: '/admin/reports', label: 'Reports', icon: BarChart3, area: 'finance' }],
  },
  {
    title: 'System',
    items: [
      { href: '/admin/team', label: 'Team & roles', icon: UserCog, area: 'settings' },
      { href: '/admin/settings/insurance', label: 'Insurance', icon: Shield, area: 'settings' },
      { href: '/admin/settings/events', label: 'Tracking events', icon: CalendarClock, area: 'orders' },
      { href: '/admin/settings/policies', label: 'Policies', icon: FileCheck2, area: 'settings' },
      { href: '/admin/settings/activity-logs', label: 'Activity logs', icon: Activity, area: 'settings' },
    ],
  },
]

const ROLE_LABEL: Record<string, string> = { SUPER_ADMIN: 'Super admin', OPERATIONS: 'Operations', FINANCE: 'Finance', SUPPORT: 'Support', DISPATCHER: 'Dispatcher' }

function NavList({ pathname, onNavigate, canView, counts }: { pathname: string; onNavigate?: () => void; canView: (a: AdminArea) => boolean; counts?: NavCounts }) {
  const active = (item: NavItem) => (item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`))
  return (
    <nav aria-label="Admin" className="flex-1 overflow-y-auto pb-6">
      {GROUPS.map((group) => {
        const items = group.items.filter((i) => canView(i.area))
        if (!items.length) return null
        return (
          <div key={group.title}>
            <p className="px-[26px] pb-[5px] pt-3 text-[10.5px] font-bold uppercase tracking-[1.5px] text-[#AEB3FA]">{group.title}</p>
            <ul className="flex flex-col gap-0.5">
              {items.map((item) => {
                const Icon = item.icon
                if (item.soon) {
                  return (
                    <li key={item.label}>
                      <span aria-disabled="true" className="mx-3 flex h-[33px] cursor-not-allowed items-center gap-[11px] rounded-[9px] px-3.5 text-sm text-white/45">
                        <Icon size={18} aria-hidden="true" />
                        <span className="flex-1 truncate">{item.label}</span>
                        <span className="flex-none rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase">Soon</span>
                      </span>
                    </li>
                  )
                }
                const on = active(item)
                const n = item.count && counts ? counts[item.count] : 0
                return (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={on ? 'page' : undefined}
                      className={`mx-3 flex h-[33px] items-center gap-[11px] rounded-[9px] px-3.5 text-sm transition-colors ${on ? 'bg-white font-semibold text-[#3D47F2]' : 'text-[#E6E8FF] hover:bg-white/10 hover:text-white'}`}
                    >
                      <Icon size={18} aria-hidden="true" />
                      <span className="flex-1 truncate">{item.label}</span>
                      {n > 0 ? <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E5332A] px-1.5 text-[11px] font-bold text-white" aria-label={`${n} waiting`}>{n > 99 ? '99+' : n}</span> : null}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </nav>
  )
}

function Brand() {
  return (
    <div className="flex h-[72px] flex-none items-center border-b border-white/15 px-[26px]">
      <Link href="/admin/monitor" aria-label="Alcott admin home">
        <img src="/alcott-white-logo-sidebar-home.png" alt="Alcott" className="h-[34px] w-auto" />
      </Link>
      <span className="ml-2.5 rounded-md bg-white/15 px-[7px] py-[3px] text-[11px] font-bold tracking-[1px]">ADMIN</span>
    </div>
  )
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || ''
  const { profile } = useProfile()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [search, setSearch] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const perms = profile?.admin_permissions
  // Until the profile loads (or for older backends), show everything; the API enforces access.
  const canView = (area: AdminArea) => !perms || Boolean(perms.areas[area])
  const counts = useQuery({
    queryKey: ['admin', 'nav-counts'],
    queryFn: async () => (await apiClient.get('/admin/nav-counts')).data.data as NavCounts,
    enabled: Boolean(profile),
    refetchInterval: 60_000,
    retry: false,
  })

  // "/" jumps to search, as the hint in the box says.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !(t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className={`${outfit.className} admin-ui flex min-h-screen w-full overflow-x-hidden bg-[#F7F8FB] text-[#14202E]`}>
      <aside className="fixed z-40 hidden h-full w-[248px] flex-col bg-[#3D47F2] text-white lg:flex">
        <Brand />
        <NavList pathname={pathname} canView={canView} counts={counts.data} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative flex h-full w-[264px] flex-col bg-[#3D47F2] text-white">
            <div className="flex items-center justify-between pr-3">
              <Brand />
              <button onClick={() => setMobileOpen(false)} aria-label="Close menu" className="rounded-lg p-2 hover:bg-white/10"><X size={20} /></button>
            </div>
            <NavList pathname={pathname} canView={canView} counts={counts.data} onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:ml-[248px]">
        <header className="sticky top-0 z-30 flex h-[72px] items-center gap-3.5 border-b border-[#EEF0F4] bg-white px-4 lg:px-7">
          <button onClick={() => setMobileOpen(true)} aria-label="Open menu" className="rounded-lg p-2 hover:bg-[#F7F8FB] lg:hidden"><Menu size={22} /></button>
          <form
            className="flex h-[42px] min-w-0 max-w-[460px] flex-[1_1_460px] items-center gap-2.5 rounded-[10px] border border-[#D5D9E2] bg-[#F7F8FB] px-3.5 text-[#8A94A6] focus-within:border-[#3D47F2] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#3D47F2]/15"
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              const q = search.trim()
              if (q) window.location.href = `/admin/orders?q=${encodeURIComponent(q)}`
            }}
          >
            <Search size={18} aria-hidden="true" />
            <label htmlFor="admin-search" className="sr-only">Search orders</label>
            <input
              ref={searchRef}
              id="admin-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ID, tracking number or customer"
              className="min-w-0 flex-1 border-0 bg-transparent text-sm text-[#14202E] outline-none placeholder:text-[#8A94A6]"
            />
            <kbd className="hidden rounded-md border border-[#D5D9E2] px-1.5 text-xs font-normal sm:inline">/</kbd>
          </form>
          <div className="ml-auto">
            <HeaderActions isAdmin adminLook roleLabel={perms ? ROLE_LABEL[perms.role] ?? perms.role : undefined} />
          </div>
        </header>
        <main className="flex-1 pb-8">
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </main>
      </div>
    </div>
  )
}
