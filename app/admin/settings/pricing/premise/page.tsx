'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/** Local delivery rates now live on the pricing overview. */
export default function PricingPremisePage() {
  const router = useRouter()
  useEffect(() => { router.replace('/admin/settings/pricing#local') }, [router])
  return null
}
