'use client'

import type { ComponentType, SVGProps } from 'react'
import { Bot, Building2, FileText, ShieldAlert, Headphones, LayoutDashboard, Package, Plane, Settings, ShoppingCart, Truck, Wallet } from 'lucide-react'

export type UserNavKey = 'home' | 'ship' | 'orders' | 'freight' | 'wallet' | 'claims' | 'inbox' | 'settings' | 'shop' | 'business' | 'assistant'

type NavIcon = ComponentType<SVGProps<SVGSVGElement>>

export interface NavItem {
    key: UserNavKey
    href: string
    label: string
    icon: NavIcon
    /** Shown in the sidebar but disabled until the feature launches. */
    comingSoon?: boolean
    /** Included in the mobile bottom bar (max five). */
    bottomNav?: boolean
    /** Short label for the mobile bottom bar. */
    shortLabel?: string
}

export const NAV_ITEMS: NavItem[] = [
    { key: 'home', href: '/home', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard as NavIcon, bottomNav: true },
    { key: 'ship', href: '/shipment/new', label: 'Ship', icon: Package as NavIcon, bottomNav: true },
    { key: 'orders', href: '/orders', label: 'Shipments', icon: Truck as NavIcon, bottomNav: true },
    { key: 'freight', href: '/freight-quotes', label: 'Freight quotes', icon: Plane as NavIcon },
    { key: 'wallet', href: '/wallet', label: 'Wallet and documents', shortLabel: 'Wallet', icon: Wallet as NavIcon, bottomNav: true },
    { key: 'claims', href: '/claims', label: 'Claims', icon: ShieldAlert as NavIcon },
    { key: 'inbox', href: '/inbox', label: 'Support', icon: Headphones as NavIcon, bottomNav: true },
    { key: 'settings', href: '/settings', label: 'Settings', icon: Settings as NavIcon },
    { key: 'shop', href: '/shop-and-ship', label: 'Shop & Ship orders', icon: ShoppingCart as NavIcon, comingSoon: true },
    { key: 'business', href: '#', label: 'Business account', icon: Building2 as NavIcon, comingSoon: true },
    { key: 'assistant', href: '#', label: 'Alcott assistant', icon: Bot as NavIcon, comingSoon: true },
]

export const DocumentsIcon = FileText as NavIcon
