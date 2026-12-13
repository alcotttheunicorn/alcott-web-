'use client'

import Link from 'next/link'
import { X } from 'lucide-react'
import type { UserNavKey } from '@/components/shared/nav-icons'
import { SidebarNav } from './SidebarNav'

interface MobileSidebarProps {
    onClose: () => void
    activeNav?: UserNavKey
    inboxBadge?: boolean
}

export function MobileSidebar({ onClose, activeNav, inboxBadge }: MobileSidebarProps) {
    return (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="fixed inset-0 bg-black/40" onClick={onClose} />
            <div className="relative flex w-72 max-w-[85vw] flex-col bg-white">
                <div className="flex items-center justify-between px-5 pb-2 pt-5">
                    <Link href="/" aria-label="Alcott home" onClick={onClose}>
                        <img src="/alcott-small.png" alt="Alcott" className="h-8 w-auto" />
                    </Link>
                    <button onClick={onClose} className="rounded-lg p-2 text-[#14202E] hover:bg-[#F3F5FF]" aria-label="Close menu">
                        <X size={20} />
                    </button>
                </div>
                <SidebarNav activeNav={activeNav} inboxBadge={inboxBadge} onNavigate={onClose} />
            </div>
        </div>
    )
}
