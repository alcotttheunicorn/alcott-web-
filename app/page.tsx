'use client'

import { useEffect, useState } from 'react'
import { toast } from '@/components/ui/use-toast'
import { useCheckPricing } from '@/hooks/use-pricing'
import { useExchangeRate } from '@/hooks/use-pricing'
import { useShipmentCategories } from '@/hooks/use-shipments'
import { useCurrency } from '@/components/providers/currency-provider'
import type { PricingResult } from '@/lib/api/types'
import { TopContactBar } from '@/components/landing/TopContactBar'
import { LandingHeader } from '@/components/landing/LandingHeader'
import { CheckRatesSection } from '@/components/landing/CheckRatesSection'
import { LandingHeroSection } from '@/components/landing/LandingHeroSection'
import {
  AppDownloadSection,
  BusinessLogisticsSection,
  GlobalShoppingSection,
  PerformanceMetricsSection,
  ServiceOfferingsSection,
  ShippingProcessSection,
} from '@/components/landing/LandingShowcaseSections'
import { FAQSection } from '@/components/landing/FAQSection'
import { TestimonialsSection } from '@/components/testimonials-section'
import { Footer } from '@/components/footer'

export default function HomePage() {
  const checkRatesMutation = useCheckPricing()
  const { data: exchangeRate } = useExchangeRate()
  const { data: categories = [] } = useShipmentCategories()
  const { currency } = useCurrency()
  const [pickupAddress, setPickupAddress] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [weight, setWeight] = useState('')
  const [category, setCategory] = useState('')
  const [pricingResult, setPricingResult] = useState<PricingResult | null>(null)
  const [isCheckingRates, setIsCheckingRates] = useState(false)
  const [showWhatsApp, setShowWhatsApp] = useState(false)

  useEffect(() => {
    const hero = document.getElementById('landing-hero')
    if (!hero) return

    const observer = new IntersectionObserver(([entry]) => {
      setShowWhatsApp(!entry.isIntersecting)
    })
    observer.observe(hero)
    return () => observer.disconnect()
  }, [])

  const handleCheckRates = async (phoneNumber: string, email: string) => {
    if (!pickupAddress.trim() || !deliveryAddress.trim() || !weight.trim()) {
      toast({ title: 'Missing information', description: 'Please fill in all fields.' })
      return
    }

    const weightValue = parseFloat(weight)
    if (!Number.isFinite(weightValue) || weightValue <= 0) {
      toast({ title: 'Invalid weight', description: 'Please enter a valid weight.' })
      return
    }

    setIsCheckingRates(true)
    try {
      const response = await checkRatesMutation.mutateAsync({
        sender_address: pickupAddress.trim(),
        receiver_address: deliveryAddress.trim(),
        weight: weightValue,
        category: category ? category.toUpperCase() : undefined,
        sender_email: email.trim() || undefined,
        sender_phone_number: phoneNumber.trim() || undefined,
      })
      setPricingResult(response.data)
    } catch {
      toast({ title: 'Could not fetch rates', description: 'Please try again later.' })
    } finally {
      setIsCheckingRates(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <div className="sticky top-0 z-50">
        <TopContactBar />
        <LandingHeader />
      </div>
      <main className="flex-1">
        <LandingHeroSection>
          <CheckRatesSection
            pickupAddress={pickupAddress}
            onPickupChange={setPickupAddress}
            deliveryAddress={deliveryAddress}
            onDeliveryChange={setDeliveryAddress}
            weight={weight}
            onWeightChange={setWeight}
            categories={categories}
            category={category}
            onCategoryChange={setCategory}
            onCheckRates={handleCheckRates}
            isCheckingRates={isCheckingRates}
            pricingResult={pricingResult}
            onClearResult={() => setPricingResult(null)}
            displayCurrency={currency}
            ngnPerUsd={exchangeRate?.ngn_per_usd}
          />
        </LandingHeroSection>
        <AppDownloadSection />
        <ShippingProcessSection />
        <ServiceOfferingsSection />
        <GlobalShoppingSection />
        <PerformanceMetricsSection />
        <FAQSection />
        <TestimonialsSection />
        <BusinessLogisticsSection />
      </main>
      <Footer />
      {showWhatsApp && (
        <a
          href="https://wa.me/2349060007571"
          aria-label="Chat with Alcott on WhatsApp"
          className="fixed bottom-5 right-5 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl transition-transform hover:scale-105 sm:bottom-7 sm:right-7"
        >
          <svg width="26" height="26" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
            <path d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3Zm0 23.6a10.6 10.6 0 0 1-5.4-1.5l-.4-.2-3.9 1 1-3.8-.2-.4A10.6 10.6 0 1 1 16 26.6Zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.7 8.7 0 0 1-2.6-1.6 9.6 9.6 0 0 1-1.8-2.2c-.2-.3 0-.5.1-.7l.5-.6.3-.5a.6.6 0 0 0 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.6 3.6 0 0 0-1.1 2.7 6.3 6.3 0 0 0 1.3 3.3 14.4 14.4 0 0 0 5.5 4.9c2.1.8 2.5.7 3 .6a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.6-.3Z" />
          </svg>
        </a>
      )}
    </div>
  )
}
