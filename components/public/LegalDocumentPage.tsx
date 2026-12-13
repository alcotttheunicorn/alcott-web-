'use client'

import Link from 'next/link'
import { useEffect, useState, type ReactNode } from 'react'
import { PublicPageShell } from '@/components/public/PublicPageShell'
import type { PrivacyPolicy } from '@/lib/api/policies-api'
import type { ApiResponse } from '@/lib/api/types'

type LegalKind = 'terms' | 'privacy'

const LEGAL_LINKS: { kind: LegalKind; label: string; href: string }[] = [
  { kind: 'terms', label: 'Terms of use', href: '/terms' },
  { kind: 'privacy', label: 'Privacy policy', href: '/policies' },
]

function toItems(raw: unknown): PrivacyPolicy[] {
  if (Array.isArray(raw)) return raw as PrivacyPolicy[]
  if (!raw || typeof raw !== 'object') return []
  const record = raw as Record<string, unknown>
  for (const key of ['privacy_policies', 'terms', 'terms_of_use', 'policies', 'data', 'items']) {
    if (Array.isArray(record[key])) return record[key] as PrivacyPolicy[]
  }
  return [record as PrivacyPolicy]
}

/** Picks the active record with the latest effective date. */
function pickCurrent(items: PrivacyPolicy[]): PrivacyPolicy | null {
  const withContent = items.filter((item) => typeof item.content === 'string' && item.content.trim())
  if (!withContent.length) return null
  const active = withContent.filter((item) => item.is_active !== false)
  const pool = active.length ? active : withContent
  return pool
    .slice()
    .sort((a, b) => new Date(b.effective_date ?? b.updated_at ?? 0).getTime() - new Date(a.effective_date ?? a.updated_at ?? 0).getTime())[0]
}

function formatDate(value?: string) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

const HEADING = /^\d{1,2}\.\s+\S/
const SUBHEADING_MAX = 60

/** Turns the plain-text policy (as typed in the admin) into headings, lists and paragraphs. */
function renderContent(content: string): ReactNode[] {
  const blocks = content.replace(/\r\n/g, '\n').split(/\n\s*\n/)
  const nodes: ReactNode[] = []

  blocks.forEach((block, index) => {
    const text = block.trim()
    if (!text) return
    // The version line is shown separately above the document.
    if (index === 0 && /^version\s/i.test(text)) return

    const lines = text.split('\n')
    const isList = lines.every((line) => /^\s*(-|•|\d+\.)\s+/.test(line)) && lines.length > 0 && !(lines.length === 1 && HEADING.test(text))

    if (lines.length === 1 && HEADING.test(text) && text.length <= 80 && !/[.:;]$/.test(text)) {
      nodes.push(
        <h2 key={index} className="scroll-mt-40 pt-4 text-xl font-extrabold text-[#14202E] sm:text-2xl">
          {text}
        </h2>,
      )
      return
    }

    if (isList) {
      const ordered = lines.every((line) => /^\s*\d+\.\s+/.test(line))
      const items = lines.map((line, i) => {
        const nested = /^\s{2,}/.test(line)
        const body = line.replace(/^\s*(-|•|\d+\.)\s+/, '')
        return (
          <li key={i} className={nested ? 'ml-6 list-[circle]' : ''}>
            {body}
          </li>
        )
      })
      nodes.push(
        ordered ? (
          <ol key={index} className="list-decimal space-y-2 pl-6 text-[15px] leading-7 text-[#3A4654] sm:text-base">{items}</ol>
        ) : (
          <ul key={index} className="list-disc space-y-2 pl-6 text-[15px] leading-7 text-[#3A4654] sm:text-base">{items}</ul>
        ),
      )
      return
    }

    if (lines.length === 1 && text.length <= SUBHEADING_MAX && !/[.:;,)]$/.test(text)) {
      nodes.push(
        <h3 key={index} className="pt-2 text-base font-bold text-[#14202E] sm:text-lg">
          {text}
        </h3>,
      )
      return
    }

    nodes.push(
      <p key={index} className="whitespace-pre-line text-[15px] leading-7 text-[#3A4654] sm:text-base">
        {text}
      </p>,
    )
  })

  return nodes
}

interface LegalDocumentPageProps {
  kind: LegalKind
  fallbackTitle: string
  load: () => Promise<ApiResponse<PrivacyPolicy[]>>
}

export function LegalDocumentPage({ kind, fallbackTitle, load }: LegalDocumentPageProps) {
  const [document, setDocument] = useState<PrivacyPolicy | null | undefined>(undefined)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    load()
      .then((res) => {
        if (cancelled) return
        const payload = (res as { data?: unknown })?.data ?? res
        setDocument(pickCurrent(toItems(payload)))
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
    return () => {
      cancelled = true
    }
  }, [load])

  const title = fallbackTitle
  const effective = formatDate(document?.effective_date)
  const version = document?.version?.trim()
  const meta = [version ? `Version ${version.replace(/^v/i, '')}` : '', effective ? `Effective ${effective}` : '']
    .filter(Boolean)
    .join(' · ')

  return (
    <PublicPageShell kicker="Legal" title="Terms and policies">
      <section className="bg-white">
        <div className="mx-auto grid max-w-[1200px] gap-8 px-5 py-10 sm:px-8 lg:grid-cols-[240px_1fr] lg:gap-14 lg:px-10 lg:py-14">
          <nav aria-label="Legal documents" className="lg:sticky lg:top-40 lg:self-start">
            <ul className="flex gap-2 overflow-x-auto lg:flex-col lg:gap-1">
              {LEGAL_LINKS.map((link) => {
                const active = link.kind === kind
                return (
                  <li key={link.kind}>
                    <Link
                      href={link.href}
                      aria-current={active ? 'page' : undefined}
                      className={`block whitespace-nowrap rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                        active ? 'bg-[#EEF0FF] text-[#3D47F2]' : 'text-[#3A4654] hover:bg-[#F3F5FF] hover:text-[#3D47F2]'
                      }`}
                    >
                      {link.label}
                    </Link>
                  </li>
                )
              })}
              <li>
                <Link
                  href="/help"
                  className="block whitespace-nowrap rounded-xl px-4 py-3 text-sm font-semibold text-[#3A4654] transition-colors hover:bg-[#F3F5FF] hover:text-[#3D47F2]"
                >
                  Help centre
                </Link>
              </li>
            </ul>
          </nav>

          <article className="min-w-0 max-w-[760px]">
            {document === undefined && !error ? (
              <div className="space-y-4" aria-busy="true">
                <div className="h-4 w-56 animate-pulse rounded bg-[#EEF0F5]" />
                <div className="h-8 w-72 animate-pulse rounded bg-[#EEF0F5]" />
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-4 w-full animate-pulse rounded bg-[#F3F5FF]" />
                ))}
              </div>
            ) : error || !document ? (
              <div className="rounded-2xl border border-[#E6E8EE] bg-[#F8F9FC] p-8 text-center">
                <h2 className="text-lg font-bold text-[#14202E]">{title} is not available right now</h2>
                <p className="mt-2 text-sm text-[#5B6675]">
                  Please try again shortly, or email{' '}
                  <a href="mailto:info@alcott.com.ng" className="font-semibold text-[#3D47F2]">info@alcott.com.ng</a>{' '}
                  for a copy.
                </p>
              </div>
            ) : (
              <>
                {meta && <p className="text-sm text-[#5B6675]">{meta}</p>}
                <h2 className="mt-2 text-2xl font-extrabold text-[#14202E] sm:text-3xl">{title}</h2>
                <div className="mt-6 space-y-5">{renderContent(document.content ?? '')}</div>
                <div className="mt-10 rounded-2xl bg-[#F3F5FF] p-5 text-sm text-[#3A4654]">
                  Questions about this document? Email{' '}
                  <a href="mailto:info@alcott.com.ng" className="font-semibold text-[#3D47F2]">info@alcott.com.ng</a>{' '}
                  or call <a href="tel:+2349060007571" className="font-semibold text-[#3D47F2]">+234 906 000 7571</a>.
                </div>
              </>
            )}
          </article>
        </div>
      </section>
    </PublicPageShell>
  )
}
