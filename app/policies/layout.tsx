import type { Metadata } from 'next'
import { pageMeta } from '@/lib/site/meta'

export const metadata: Metadata = pageMeta('Privacy policy', 'How Alcott Logistics collects, uses and protects your personal information.', '/policies')

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
