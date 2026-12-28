import type { Metadata } from 'next'
import { pageMeta } from '@/lib/site/meta'

export const metadata: Metadata = pageMeta('Help centre: shipping guides, customs and duty, packing', 'Answers on what you can ship, how to pack, customs and duty in Nigeria, delivery times, payments, refunds, insurance and claims.', '/help')

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
