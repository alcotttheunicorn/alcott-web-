import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Help centre: shipping guides, customs and duty, packing',
  description: 'Answers on what you can ship, how to pack, customs and duty in Nigeria, delivery times, payments, refunds, insurance and claims.',
  alternates: { canonical: '/help' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
