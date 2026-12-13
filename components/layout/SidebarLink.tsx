'use client'

import Link from 'next/link'
import type { ComponentType, SVGProps } from 'react'

interface SidebarLinkProps {
    href: string
    icon: ComponentType<SVGProps<SVGSVGElement>>
    label: string
    active?: boolean
    onClick?: () => void
    hasBadge?: boolean
    comingSoon?: boolean
}

export function SidebarLink({ href, icon: Icon, label, active, onClick, hasBadge, comingSoon }: SidebarLinkProps) {
    if (comingSoon) {
        return (
            <li>
                <span
                    aria-disabled="true"
                    className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold text-[#8A94A6]"
                >
                    <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{label}</span>
                    <span className="shrink-0 rounded-full bg-[#F1F3F7] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#5B6675]">Soon</span>
                </span>
            </li>
        )
    }
    return (
        <li>
            <Link
                href={href}
                onClick={onClick}
                aria-current={active ? 'page' : undefined}
                className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold transition-colors ${
                    active ? 'bg-[#3D47F2] text-white shadow-[0_6px_16px_-6px_rgba(61,71,242,0.6)]' : 'text-[#14202E] hover:bg-[#F3F5FF] hover:text-[#3D47F2]'
                }`}
            >
                <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{label}</span>
                {active && <span className="h-1.5 w-1.5 rounded-full bg-[#E5332A] ring-2 ring-white/80" aria-hidden="true" />}
                {hasBadge && <span className="h-2.5 w-2.5 rounded-full bg-[#E5332A]" aria-label="New messages" />}
            </Link>
        </li>
    )
}
