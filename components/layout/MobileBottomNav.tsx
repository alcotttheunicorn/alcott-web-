'use client'

import { NAV_ITEMS, type UserNavKey } from '@/components/shared/nav-icons'
import { BottomNavLink } from './BottomNavLink'

interface MobileBottomNavProps {
    activeNav?: UserNavKey
    inboxBadge?: boolean
}

export function MobileBottomNav({ activeNav, inboxBadge }: MobileBottomNavProps) {
    return (
        <div className="safe-area-pb sticky bottom-0 left-0 right-0 shrink-0 border-t border-[#EEF0F5] bg-white px-2 py-1.5 lg:hidden">
            <nav className="flex items-center justify-around" aria-label="Dashboard">
                {NAV_ITEMS.filter((item) => item.bottomNav).map((item) => (
                    <BottomNavLink
                        key={item.key}
                        href={item.href}
                        label={item.shortLabel ?? item.label}
                        icon={item.icon}
                        active={activeNav === item.key}
                        hasBadge={item.key === 'inbox' ? inboxBadge : undefined}
                    />
                ))}
            </nav>
        </div>
    )
}
