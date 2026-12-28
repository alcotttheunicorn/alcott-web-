import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Shop & Ship: buy from US, UK and China stores, delivered to Nigeria',
  description: 'Shop on Amazon, Walmart, ASOS, Shein and other stores abroad. Alcott buys or receives your order and delivers it to you in Nigeria.',
  alternates: { canonical: '/shop-and-ship' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
