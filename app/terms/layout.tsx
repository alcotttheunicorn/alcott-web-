import type { Metadata } from 'next'
import { pageMeta } from '@/lib/site/meta'

export const metadata: Metadata = pageMeta('Terms and conditions', 'The terms that apply when you ship with Alcott Logistics.', '/terms')

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
