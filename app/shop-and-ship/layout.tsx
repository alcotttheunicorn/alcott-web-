import type { Metadata } from 'next'
import { pageMeta } from '@/lib/site/meta'

export const metadata: Metadata = pageMeta('Shop & Ship: buy from US, UK and China stores, delivered to Nigeria', 'Shop on Amazon, Walmart, ASOS, Shein and other stores abroad. Alcott buys or receives your order and delivers it to you in Nigeria.', '/shop-and-ship')

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
