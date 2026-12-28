import type { Metadata } from 'next'
import { pageMeta } from '@/lib/site/meta'

export const metadata: Metadata = pageMeta(
  'Nigeria import duty calculator',
  'Estimate Nigeria Customs import duty and the 4% FCS on your goods, worked out the same way as a PAAR: CIF value, insurance, freight and HS duty rate.',
  '/duty-calculator',
)

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
