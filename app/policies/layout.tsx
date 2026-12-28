import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Privacy policy',
  description: 'How Alcott Logistics collects, uses and protects your personal information.',
  alternates: { canonical: '/policies' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
