'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, type ComponentType } from 'react'
import {
  Activity, BarChart3, Bike, Boxes, Building2, CalendarClock, ClipboardList, FileCheck2, Globe2, Headphones,
  LayoutDashboard, LineChart, Mail, Map, Megaphone, Menu, Package, Percent, Plane, ReceiptText, Route, Scale, Search,
  Shield, ShieldCheck, ShoppingCart, Tag, Truck, UserCog, Users, Wallet, Warehouse, X, type LucideProps,
} from 'lucide-react'
import { useProfile } from '@/hooks/use-profile'
import { HeaderActions } from '@/components/layout/HeaderActions'
import type { AdminArea } from '@/lib/api/types'

type NavItem = { href: string; label: string; icon: ComponentType<LucideProps>; area: AdminArea; soon?: boolean; exact?: boolean }
type NavGroup = { title: string; items: NavItem[] }

const GROUPS: NavGroup[] = [
  {
    title: 'Operations',
    items: [
      { href: '/admin/monitor', label: 'Overview', icon: LayoutDashboard, area: 'orders' },
      { href: '/admin/email', label: 'Email', icon: Mail, area: 'mail' },
      { href: '/admin/orders', label: 'Orders', icon: Package, area: 'orders' },
      { href: '/admin/freight-quotes', label: 'Freight RFQs', icon: Plane, area: 'orders' },
      { href: '/admin/claims', label: 'Claims', icon: ShieldCheck, area: 'orders' },
      { href: '/admin/shop', label: 'Shop & Ship', icon: ShoppingCart, area: 'orders' },
      { href: '/admin/dispatch', label: 'Dispatch', icon: Route, area: 'dispatch' },
      { href: '/admin/live-map', label: 'Riders live map', icon: Map, area: 'dispatch' },
      { href: '/admin/riders', label: 'Riders', icon: Bike, area: 'dispatch' },
      { href: '#hub', label: 'Hub intake', icon: Warehouse, area: 'orders', soon: true },
      { href: '#manifests', label: 'Manifests', icon: ClipboardList, area: 'orders', soon: true },
      { href: '#bookings', label: 'Bookings & labels', icon: Boxes, area: 'orders', soon: true },
    ],
  },
  {
    title: 'Customers',
    items: [
      { href: '/admin/users', label: 'Users', icon: Users, area: 'users' },
      { href: '/admin/inbox', label: 'Support inbox', icon: Headphones, area: 'users' },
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

function NavList({ pathname, onNavigate, canView }: { pathname: string; onNavigate?: () => void; canView: (a: AdminArea) => boolean }) {
  const active = (item: NavItem) => (item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`))
  return (
    <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 pb-6">
      {GROUPS.map((group) => {
        const items = group.items.filter((i) => canView(i.area))
        if (!items.length) return null
        return (
          <div key={group.title} className="mt-4">
            <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-white/60">{group.title}</p>
            <ul className="space-y-0.5">
              {items.map((item) => {
                const Icon = item.icon
                if (item.soon) {
                  return (
                    <li key={item.label}>
                      <span aria-disabled="true" className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-white/45">
                        <Icon size={16} aria-hidden="true" />
                        <span className="flex-1">{item.label}</span>
                        <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase">Soon</span>
                      </span>
                    </li>
                  )
                }
                const on = active(item)
                return (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={on ? 'page' : undefined}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${on ? 'bg-white text-[#3D47F2]' : 'text-white/90 hover:bg-white/10'}`}
                    >
                      <Icon size={16} aria-hidden="true" />
                      {item.label}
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
    <div className="flex items-center gap-2 px-5 pb-1 pt-5">
      <Link href="/admin/monitor" aria-label="Alcott admin home">
        <img src="/alcott-white-logo-sidebar-home.png" alt="Alcott" className="h-8 w-auto" />
      </Link>
      <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-bold tracking-wider">ADMIN</span>
    </div>
  )
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || ''
  const { profile } = useProfile()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [search, setSearch] = useState('')
  const perms = profile?.admin_permissions
  // Until the profile loads (or for older backends), show everything; the API enforces access.
  const canView = (area: AdminArea) => !perms || Boolean(perms.areas[area])

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-[#F6F7FB]">
      <aside className="fixed z-40 hidden h-full w-60 flex-col bg-[#3D47F2] text-white lg:flex">
        <Brand />
        <NavList pathname={pathname} canView={canView} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative flex h-full w-64 flex-col bg-[#3D47F2] text-white">
            <div className="flex items-center justify-between pr-3">
              <Brand />
              <button onClick={() => setMobileOpen(false)} aria-label="Close menu" className="mt-4 rounded-lg p-2 hover:bg-white/10"><X size={20} /></button>
            </div>
            <NavList pathname={pathname} canView={canView} onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:ml-60">
        <header className="sticky top-0 z-30 border-b border-[#EEF0F5] bg-white/95 px-4 py-3 backdrop-blur lg:px-6">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} aria-label="Open menu" className="rounded-lg p-2 hover:bg-gray-100 lg:hidden"><Menu size={22} /></button>
            <form
              className="relative max-w-md flex-1"
              onSubmit={(e) => {
                e.preventDefault()
                const q = search.trim()
                if (q) window.location.href = `/admin/orders?q=${encodeURIComponent(q)}`
              }}
            >
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A94A6]" aria-hidden="true" />
              <label htmlFor="admin-search" className="sr-only">Search orders</label>
              <input
                id="admin-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tracking number or customer"
                className="w-full rounded-full border-0 bg-[#F3F5FF] py-2.5 pl-9 pr-4 text-sm text-[#14202E] placeholder:text-[#8A94A6] focus:bg-white focus:ring-2 focus:ring-[#3D47F2]"
              />
            </form>
            <div className="ml-auto flex items-center gap-3">
              {perms && <span className="hidden rounded-full bg-[#EEF0FF] px-3 py-1 text-xs font-bold text-[#3D47F2] md:inline">{ROLE_LABEL[perms.role] ?? perms.role}</span>}
              <HeaderActions isAdmin />
            </div>
          </div>
        </header>
        <main className="flex-1 pb-8">
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </main>
      </div>
    </div>
  )
}
