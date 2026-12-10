'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, PackageCheck, Search } from 'lucide-react'

import { useAuth } from '@/hooks/use-auth'
import styles from './LandingIllustrations.module.css'

export function LandingHeroSection({ children }: { children: ReactNode }) {
  const [trackingNumber, setTrackingNumber] = useState('')
  const router = useRouter()
  const { isAuthenticated } = useAuth()

  const handleTrack = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trackingId = trackingNumber.trim()
    if (trackingId) {
      const redirectUrl = `/search?q=${encodeURIComponent(trackingId)}`
      router.push(isAuthenticated ? redirectUrl : `/lets-get-you-in?redirect=${encodeURIComponent(redirectUrl)}`)
    }
  }

  return (
    <section id="landing-hero" className={`relative isolate overflow-hidden ${styles.hero}`}>
      <div className="relative z-10 mx-auto grid w-full max-w-[1200px] items-start gap-8 px-5 pb-[210px] pt-8 sm:px-8 sm:pb-[240px] lg:min-h-[1540px] lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:px-10 lg:pb-[470px] lg:pt-16">
        <div className="flex flex-col items-start gap-5">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#4043FF] px-4 py-2 text-xs font-bold tracking-[0.12em] text-white">
            <PackageCheck size={15} aria-hidden="true" />
            GLOBAL LOGISTICS, LOCAL EXPERTISE
          </span>
          <h1 className="max-w-2xl text-[44px] font-extrabold leading-[1.04] tracking-tight text-[#14202E] sm:text-5xl lg:text-[66px]">
            Ship <span className="text-[#4043FF]">anything.</span>
            <br className="hidden lg:block" />
            {' '}
            <span className="text-[#4043FF]">Anywhere</span>
            <span className="text-[#E5332A]">.</span>
            <br className="hidden lg:block" />
            {' '}We handle the rest.
          </h1>
          <p className="max-w-[560px] text-base leading-relaxed text-[#3A4654] sm:text-lg">
            End-to-end logistics for individuals and businesses, from local
            deliveries and international shipping to air and sea freight,
            customs clearance and last-mile delivery.
          </p>
          <form
            id="track"
            onSubmit={handleTrack}
            className="flex h-14 w-full max-w-[520px] items-center gap-2 rounded-full border border-[#DDE0EA] bg-white p-1.5 pl-5 shadow-sm"
          >
            <Search size={20} className="shrink-0 text-[#8A94A6]" aria-hidden="true" />
            <label className="sr-only" htmlFor="tracking-number">Tracking number</label>
            <input
              id="tracking-number"
              type="text"
              value={trackingNumber}
              onChange={(event) => setTrackingNumber(event.target.value)}
              placeholder="Enter tracking number"
              className="min-w-0 flex-1 bg-transparent text-sm text-[#14202E] outline-none placeholder:text-[#8A94A6] sm:text-base"
            />
            <button
              type="submit"
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#4043FF] px-5 text-sm font-bold text-white transition-colors hover:bg-[#3036D6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4043FF]"
            >
              Track <ArrowRight size={16} aria-hidden="true" />
            </button>
          </form>
          <a
            href="#quote"
            className="inline-flex h-14 w-full max-w-[520px] items-center justify-center gap-3 rounded-full bg-[#4043FF] px-7 text-base font-bold text-white transition-colors hover:bg-[#3036D6]"
          >
            Request a delivery <ArrowRight size={18} aria-hidden="true" />
          </a>
          <div className="flex flex-wrap gap-x-12 gap-y-3 pt-1">
            {[
              ['18,000+', 'Parcels delivered'],
              ['8+', 'Years in business'],
              ['220+', 'Global destinations'],
            ].map(([value, label]) => (
              <div key={label}>
                <p className="text-xl font-extrabold text-[#14202E] sm:text-2xl">{value}</p>
                <p className="text-sm text-[#5B6675]">{label}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="w-full">{children}</div>
      </div>

      <svg
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-[200px] w-full lg:h-[470px] ${styles.portScene}`}
        viewBox="0 0 1440 470"
        preserveAspectRatio="xMidYMax slice"
        role="img"
        aria-label="Animated cargo containers being loaded onto a truck at a port"
      >
        <defs>
          <pattern id="hero-corrugation" width="10" height="62" patternUnits="userSpaceOnUse">
            <rect width="3" height="62" fill="rgba(0,0,0,.14)" />
          </pattern>
          <symbol id="hero-container" viewBox="0 0 180 62">
            <rect width="180" height="62" fill="currentColor" />
            <rect width="180" height="62" fill="url(#hero-corrugation)" />
            <rect x="1" y="1" width="178" height="60" fill="none" stroke="rgba(0,0,0,.3)" strokeWidth="2" />
          </symbol>
        </defs>
        <rect x="900" y="330" width="540" height="110" fill="#2A33D6" />
        <g fill="#3A43C8">
          <rect x="1230" y="200" width="10" height="130" />
          <rect x="1290" y="200" width="10" height="130" />
          <rect x="1200" y="196" width="160" height="12" />
          <rect x="1340" y="160" width="10" height="48" />
        </g>
        <g className={styles.farship}>
          <path d="M880 352 L1060 352 L1046 376 L892 376 Z" fill="#2A33D6" />
          <rect x="900" y="336" width="26" height="16" fill="#E5332A" />
          <rect x="928" y="336" width="26" height="16" fill="#8A94A6" />
          <rect x="956" y="336" width="26" height="16" fill="#fff" />
          <rect x="984" y="336" width="26" height="16" fill="#E5332A" />
          <rect x="928" y="320" width="26" height="16" fill="#5A62F5" />
          <rect x="956" y="320" width="26" height="16" fill="#E5332A" />
          <rect x="1028" y="326" width="18" height="26" fill="#fff" />
        </g>
        <g className={styles.portWaves} fill="none" stroke="#fff" strokeWidth="2" opacity=".18">
          <path d="M920 388 Q950 380 980 388 T1040 388 T1100 388 T1160 388 T1220 388 T1280 388 T1340 388 T1400 388 T1460 388" />
          <path d="M920 410 Q950 402 980 410 T1040 410 T1100 410 T1160 410 T1220 410 T1280 410 T1340 410 T1400 410 T1460 410" />
        </g>
        <rect y="440" width="1440" height="30" fill="#2A33D6" />
        <rect y="438" width="1440" height="4" fill="#E5332A" />
        <use href="#hero-container" x="20" y="378" width="180" height="62" style={{ color: '#8A94A6' }} />
        <use href="#hero-container" x="20" y="316" width="180" height="62" style={{ color: '#E5332A' }} />
        <use href="#hero-container" x="200" y="378" width="180" height="62" style={{ color: '#3D47F2' }} />
        <use href="#hero-container" x="380" y="378" width="180" height="62" style={{ color: '#E5332A' }} />
        <use href="#hero-container" x="200" y="316" width="180" height="62" style={{ color: '#F2F3F7' }} />
        <use href="#hero-container" x="380" y="316" width="180" height="62" style={{ color: '#8A94A6' }} />
        <use href="#hero-container" x="200" y="254" width="180" height="62" style={{ color: '#5A62F5' }} />
        <g fill="#E5332A">
          <rect x="166" y="110" width="18" height="330" />
          <rect x="842" y="110" width="18" height="330" />
          <rect x="150" y="104" width="726" height="28" rx="4" />
        </g>
        <rect x="150" y="98" width="726" height="8" fill="#C0211A" />
        <text x="420" y="124" fill="#fff" fontFamily="Outfit, sans-serif" fontSize="16" fontWeight="800" letterSpacing="3">ALCOTT</text>
        <g className={styles.truck}>
          <rect x="596" y="392" width="208" height="12" fill="#14202E" />
          <rect x="800" y="398" width="84" height="10" fill="#14202E" />
          <path d="M812 400 L812 344 Q812 336 820 336 L862 336 Q874 336 880 350 L886 372 L886 400 Z" fill="#3D47F2" />
          <path d="M846 344 L866 344 Q872 344 874 352 L878 368 L846 368 Z" fill="#BFE3FF" />
          <rect x="806" y="334" width="6" height="66" fill="#2A33D6" />
          <g fill="#14202E">
            <circle cx="626" cy="420" r="18" /><circle cx="664" cy="420" r="18" />
            <circle cx="836" cy="420" r="18" /><circle cx="868" cy="420" r="18" />
          </g>
          <g fill="#8A94A6">
            <circle cx="626" cy="420" r="7" /><circle cx="664" cy="420" r="7" />
            <circle cx="836" cy="420" r="7" /><circle cx="868" cy="420" r="7" />
          </g>
        </g>
        <g className={styles.lift}>
          <use href="#hero-container" x="610" y="330" width="180" height="62" style={{ color: '#E5332A' }} />
          <text x="700" y="368" textAnchor="middle" fill="#fff" fontFamily="Outfit, sans-serif" fontSize="18" fontWeight="800" letterSpacing="2">ALCOTT</text>
        </g>
        <g className={styles.trolley}>
          <rect x="664" y="100" width="72" height="40" rx="4" fill="#14202E" />
          <rect className={styles.cable} x="684" y="138" width="3" height="184" fill="#14202E" />
          <rect className={styles.cable} x="713" y="138" width="3" height="184" fill="#14202E" />
          <rect className={styles.spreader} x="604" y="316" width="192" height="10" rx="2" fill="#14202E" />
        </g>
        <g className={styles.airplane}>
          <path
            d="M0 0 C30 -2 60 -2 80 0 L92 -4 L96 0 L80 6 C60 8 30 8 0 6 Z M34 2 L20 22 L30 22 L56 4 Z M34 2 L24 -14 L32 -14 L52 0 Z"
            fill="#fff"
            transform="rotate(-7)"
          />
        </g>
      </svg>
    </section>
  )
}
