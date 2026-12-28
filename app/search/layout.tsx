import type { Metadata } from 'next'
import { pageMeta } from '@/lib/site/meta'

export const metadata: Metadata = pageMeta('Track a shipment', 'Track your Alcott parcel or freight shipment with your tracking number and see every update from collection to delivery.', '/search')

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
