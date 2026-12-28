import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Terms and conditions',
  description: 'The terms that apply when you ship with Alcott Logistics.',
  alternates: { canonical: '/terms' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
