'use client'

import Link from 'next/link'
import { ReactNode } from 'react'

interface AdminPageHeaderProps {
    title: string
    backHref: string
    children?: ReactNode
}

export function AdminPageHeader({ title, backHref, children }: AdminPageHeaderProps) {
    return (
        <div className="mb-5 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
                <Link href={backHref} aria-label="Back" className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-lg border border-[#E6E8EE] bg-white text-[#5B6675] transition-colors hover:bg-[#F7F8FB]">
                    <svg className="h-[18px] w-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                </Link>
                <h1 className="truncate text-[22px] font-bold tracking-[-0.3px] text-[#14202E]">{title}</h1>
            </div>
            {children}
        </div>
    )
}
