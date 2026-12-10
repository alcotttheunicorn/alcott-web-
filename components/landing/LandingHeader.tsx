'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { CurrencySelector } from '@/components/ui/CurrencySelector'
import { useAuth } from '@/hooks/use-auth'
import { useRouter } from 'next/navigation'

const navigation = [
    { label: 'Home', href: '/' },
    { label: 'Ship', href: '#quote' },
    { label: 'Track', href: '#track' },
    { label: 'Shop & Ship', href: '/shop-and-ship' },
]

export function LandingHeader() {
    const { isAuthenticated, logout } = useAuth()
    const router = useRouter()
    const [menuOpen, setMenuOpen] = useState(false)
    const [scrolled, setScrolled] = useState(false)

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 8)
        handleScroll()
        window.addEventListener('scroll', handleScroll, { passive: true })
        return () => window.removeEventListener('scroll', handleScroll)
    }, [])

    const closeMenu = () => setMenuOpen(false)

    return (
        <header className={`relative w-full border-b border-[#EEF0F5] bg-white transition-all duration-300 ${scrolled ? 'shadow-sm backdrop-blur-md supports-[backdrop-filter]:bg-white/90' : ''}`}>
            <div className="mx-auto flex min-h-[68px] max-w-[1200px] items-center justify-between gap-2 px-5 sm:px-8 lg:min-h-[84px] lg:gap-5 lg:px-10">
                <Link href="/" aria-label="Alcott home" className="flex shrink-0 items-center">
                    <img src="/alcott-small.png" alt="Alcott" className="h-8 w-auto lg:h-10" />
                </Link>

                <nav aria-label="Main" className="hidden items-center gap-8 text-base font-semibold lg:flex">
                    {navigation.map(({ label, href }) => (
                        <Link
                            key={label}
                            href={href}
                            className={`transition-colors hover:text-[#4043FF] ${label === 'Home' ? 'text-[#4043FF]' : 'text-[#14202E]'}`}
                        >
                            {label}
                        </Link>
                    ))}
                </nav>

                <div className="hidden shrink-0 items-center gap-3 lg:flex">
                    <CurrencySelector />
                    {isAuthenticated ? (
                        <>
                            <Button
                                className="rounded-full bg-[#4043FF] px-5 font-semibold text-white hover:bg-[#3036D6]"
                                onClick={() => router.push('/home')}
                            >
                                Go to dashboard
                            </Button>
                            <Button
                                variant="outline"
                                className="rounded-full border-[#4043FF] px-5 font-semibold text-[#4043FF] hover:bg-[#4043FF] hover:text-white"
                                onClick={() => { logout(); router.push('/') }}
                            >
                                Sign out
                            </Button>
                        </>
                    ) : (
                        <>
                            <Button
                                variant="outline"
                                className="rounded-full border-[#4043FF] px-5 font-semibold text-[#4043FF] hover:bg-[#4043FF] hover:text-white"
                                onClick={() => router.push('/lets-get-you-in')}
                            >
                                Sign in
                            </Button>
                            <Button
                                className="rounded-full bg-[#4043FF] px-5 font-semibold text-white hover:bg-[#3036D6]"
                                onClick={() => router.push('/register')}
                            >
                                Register
                            </Button>
                        </>
                    )}
                </div>

                <div className="flex shrink-0 items-center gap-1 lg:hidden">
                    {isAuthenticated ? (
                        <Button
                            type="button"
                            className="h-9 rounded-full bg-[#4043FF] px-3 text-xs font-semibold text-white hover:bg-[#3036D6]"
                            onClick={() => router.push('/home')}
                        >
                            Dashboard
                        </Button>
                    ) : (
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                className="h-9 rounded-full border-[#4043FF] px-3 text-xs font-semibold text-[#4043FF] hover:bg-[#4043FF] hover:text-white"
                                onClick={() => router.push('/lets-get-you-in')}
                            >
                                Sign in
                            </Button>
                            <Button
                                type="button"
                                className="h-9 rounded-full bg-[#4043FF] px-3 text-xs font-semibold text-white hover:bg-[#3036D6]"
                                onClick={() => router.push('/register')}
                            >
                                Register
                            </Button>
                        </>
                    )}
                    <button
                        type="button"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#14202E] hover:bg-[#F3F5FF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#4043FF]"
                        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                        aria-expanded={menuOpen}
                        aria-controls="mobile-navigation"
                        onClick={() => setMenuOpen((open) => !open)}
                    >
                        {menuOpen ? <X size={23} aria-hidden="true" /> : <Menu size={23} aria-hidden="true" />}
                    </button>
                </div>
            </div>

            {menuOpen && (
                <nav id="mobile-navigation" aria-label="Mobile" className="absolute inset-x-0 top-full z-50 border-t border-[#EEF0F5] bg-white px-5 py-5 shadow-xl lg:hidden">
                    <div className="mx-auto flex max-w-[1200px] flex-col gap-1">
                        {navigation.map(({ label, href }) => (
                            <Link
                                key={label}
                                href={href}
                                onClick={closeMenu}
                                className="rounded-xl px-3 py-3 font-semibold text-[#14202E] hover:bg-[#F3F5FF] hover:text-[#4043FF]"
                            >
                                {label}
                            </Link>
                        ))}
                        <div className="mt-3 flex items-center justify-between border-t border-[#EEF0F5] px-3 pt-4">
                            <span className="text-sm font-semibold text-[#5B6675]">Display currency</span>
                            <CurrencySelector />
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#EEF0F5] pt-4">
                            {isAuthenticated ? (
                                <>
                                    <Button className="rounded-full bg-[#4043FF] font-semibold text-white hover:bg-[#3036D6]" onClick={() => { closeMenu(); router.push('/home') }}>
                                        Dashboard
                                    </Button>
                                    <Button variant="outline" className="rounded-full border-[#4043FF] font-semibold text-[#4043FF]" onClick={() => { closeMenu(); logout(); router.push('/') }}>
                                        Sign out
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <Button variant="outline" className="rounded-full border-[#4043FF] font-semibold text-[#4043FF]" onClick={() => { closeMenu(); router.push('/lets-get-you-in') }}>
                                        Sign in
                                    </Button>
                                    <Button className="rounded-full bg-[#4043FF] font-semibold text-white hover:bg-[#3036D6]" onClick={() => { closeMenu(); router.push('/register') }}>
                                        Register
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>
                </nav>
            )}
        </header>
    )
}
