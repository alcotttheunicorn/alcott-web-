import type { Metadata } from 'next'
import { pageMeta } from '@/lib/site/meta'

export const metadata: Metadata = pageMeta('Delete your Alcott account', 'How to delete your Alcott Logistics account and what happens to your data.', '/delete-account')

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
