import type { Metadata } from 'next'
import { pageMeta } from '@/lib/site/meta'

export const metadata: Metadata = pageMeta(
  'Request a freight quote',
  'Get a quote for air, sea, road or express shipping worldwide, door to door. Tell us what you are shipping and where, and the Alcott freight team will email your quote.',
  '/quote',
)

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
