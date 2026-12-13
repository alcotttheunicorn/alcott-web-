'use client'

import Link from 'next/link'
import type { UserNavKey } from '@/components/shared/nav-icons'
import { SidebarNav } from './SidebarNav'

interface DesktopSidebarProps {
    activeNav?: UserNavKey
    inboxBadge?: boolean
}

export function DesktopSidebar({ activeNav, inboxBadge }: DesktopSidebarProps) {
    return (
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-[#EEF0F5] bg-white lg:flex">
            <div className="px-6 pb-2 pt-6">
                <Link href="/" aria-label="Alcott home">
                    <img src="/alcott-small.png" alt="Alcott" className="h-9 w-auto" />
                </Link>
            </div>
            <SidebarNav activeNav={activeNav} inboxBadge={inboxBadge} />
        </aside>
    )
}
