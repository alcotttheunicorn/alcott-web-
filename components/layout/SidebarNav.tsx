'use client'

import Link from 'next/link'
import { NAV_ITEMS, type UserNavKey } from '@/components/shared/nav-icons'
import { SidebarLink } from './SidebarLink'

interface SidebarNavProps {
    activeNav?: UserNavKey
    inboxBadge?: boolean
    onNavigate?: () => void
}

/** Logo, nav links and the business account card, shared by desktop and mobile. */
export function SidebarNav({ activeNav, inboxBadge, onNavigate }: SidebarNavProps) {
    const live = NAV_ITEMS.filter((item) => !item.comingSoon)
    const soon = NAV_ITEMS.filter((item) => item.comingSoon && item.key !== 'business')
    return (
        <>
            <nav aria-label="Dashboard" className="flex-1 overflow-y-auto px-3 py-4">
                <ul className="space-y-1">
                    {live.map((item) => (
                        <SidebarLink
                            key={item.key}
                            href={item.href}
                            icon={item.icon}
                            label={item.label}
                            active={activeNav === item.key}
                            onClick={onNavigate}
                            hasBadge={item.key === 'inbox' ? inboxBadge : undefined}
                        />
                    ))}
                </ul>
                <p className="mt-6 px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#8A94A6]">Coming soon</p>
                <ul className="mt-2 space-y-1">
                    {soon.map((item) => (
                        <SidebarLink key={item.key} href={item.href} icon={item.icon} label={item.label} comingSoon />
                    ))}
                </ul>
            </nav>
            <div className="p-3">
                <div className="rounded-2xl bg-[#3D47F2] p-4 text-white">
                    <p className="font-bold">Shipping for a business?</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#DDE0FF]">Credit terms, team access and monthly invoices.</p>
                    <span className="mt-3 inline-flex rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide">Business accounts coming soon</span>
                    <Link href="/inbox" onClick={onNavigate} className="mt-2 block text-sm font-semibold underline underline-offset-2">
                        Ask us about business terms
                    </Link>
                </div>
            </div>
        </>
    )
}
