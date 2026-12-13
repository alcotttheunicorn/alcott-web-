'use client'

import Link from 'next/link'
import type { ComponentType, SVGProps } from 'react'

interface BottomNavLinkProps {
    href: string
    label: string
    icon: ComponentType<SVGProps<SVGSVGElement>>
    active?: boolean
    hasBadge?: boolean
}

export function BottomNavLink({ href, label, icon: Icon, active, hasBadge }: BottomNavLinkProps) {
    return (
        <Link href={href} aria-current={active ? 'page' : undefined} className={`relative flex flex-col items-center px-2 pb-1.5 pt-2 ${active ? 'text-[#3D47F2]' : 'text-[#5B6675]'}`}>
            {active && <span className="absolute -top-1.5 h-1 w-8 rounded-full bg-[#E5332A]" aria-hidden="true" />}
            <span className={`mb-1 flex h-8 w-12 items-center justify-center rounded-full ${active ? 'bg-[#3D47F2] text-white' : ''}`}>
                <Icon className="h-5 w-5" />
            </span>
            {hasBadge && <span className="absolute right-3 top-1 h-2.5 w-2.5 rounded-full bg-[#E5332A]" />}
            <span className="text-[11px] font-semibold">
                {label}
            </span>
        </Link>
    )
}
