import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Track a shipment',
  description: 'Track your Alcott parcel or freight shipment with your tracking number and see every update from collection to delivery.',
  alternates: { canonical: '/search' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
