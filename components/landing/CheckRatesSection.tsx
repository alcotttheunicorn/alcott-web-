'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Package, Plane, Ship } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LocationAutocompleteInput } from '@/components/ui/location-autocomplete-input'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { PickupMarkerIcon, DeliveryPinIcon } from '@/components/shared/location-icons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { CurrencyCode } from '@/components/providers/currency-provider'
import { convertCurrency, formatCurrency } from '@/lib/currency'
import type { PricingResult } from '@/lib/api/types'
import type { ShipmentCategoryOption } from '@/lib/api/shipment-api'

interface FreightSelectOption {
    value: string
    label: string
}

function FreightSelectField({
    label,
    defaultValue,
    value,
    onValueChange,
    options,
}: {
    label: string
    defaultValue?: string
    value?: string
    onValueChange?: (value: string) => void
    options: FreightSelectOption[]
}) {
    return (
        <label className="grid min-w-0 gap-2 text-sm font-semibold text-[#14202E]">
            {label}
            <Select defaultValue={defaultValue} value={value} onValueChange={onValueChange}>
                <SelectTrigger className="h-[50px] w-full rounded-[10px] border-[#CBD0DB] bg-white px-3 text-sm font-normal text-[#14202E] shadow-none outline-none focus-visible:border-[#4043FF] focus-visible:ring-2 focus-visible:ring-[#4043FF]/20">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent
                    className="rounded-xl border-[#E6E8EE] bg-white p-1.5 shadow-xl"
                    style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}
                >
                    {options.map((option) => (
                        <SelectItem
                            key={option.value}
                            value={option.value}
                            className="cursor-pointer rounded-lg py-2.5 text-sm text-[#14202E] focus:bg-[#F0F0FF] focus:text-[#4043FF] data-[highlighted]:bg-[#F0F0FF] data-[highlighted]:text-[#4043FF]"
                        >
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </label>
    )
}

interface CheckRatesSectionProps {
    pickupAddress: string
    onPickupChange: (value: string) => void
    deliveryAddress: string
    onDeliveryChange: (value: string) => void
    weight: string
    onWeightChange: (value: string) => void
    categories: ShipmentCategoryOption[]
    category: string
    onCategoryChange: (value: string) => void
    onCheckRates: (phoneNumber: string, email: string) => void
    isCheckingRates: boolean
    pricingResult: PricingResult | null
    onClearResult?: () => void
    displayCurrency: CurrencyCode
    ngnPerUsd?: number
}

export function CheckRatesSection({
    pickupAddress,
    onPickupChange,
    deliveryAddress,
    onDeliveryChange,
    weight,
    onWeightChange,
    categories,
    category,
    onCategoryChange,
    onCheckRates,
    isCheckingRates,
    pricingResult,
    onClearResult,
    displayCurrency,
    ngnPerUsd,
}: CheckRatesSectionProps) {
    const [phoneNumber, setPhoneNumber] = useState('')
    const [email, setEmail] = useState('')
    const [seaLoadType, setSeaLoadType] = useState('LCL')
    const [includeCustomsDelivery, setIncludeCustomsDelivery] = useState(true)
    const [airQuoteClicked, setAirQuoteClicked] = useState(false)
    const [seaQuoteClicked, setSeaQuoteClicked] = useState(false)
    const router = useRouter()
    const formatRate = (amount: number, sourceCurrency?: string) => {
        const source: CurrencyCode = sourceCurrency === 'USD' ? 'USD' : 'NGN'
        const converted = convertCurrency(amount, source, displayCurrency, ngnPerUsd)
        return formatCurrency(converted ?? amount, converted === null ? source : displayCurrency)
    }

    return (
        <section id="quote" className="w-full overflow-hidden rounded-3xl border border-[#E6E8EE] bg-white shadow-[0_30px_70px_rgba(30,40,140,.16)]">
            <div className="flex items-center gap-4 bg-[#4043FF] px-5 py-5 text-white sm:px-6">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <rect x="4" y="3" width="16" height="18" rx="2" />
                        <path d="M8 7h8M8 11h2M12 11h2M16 11h0M8 15h2M12 15h2M8 18h8" />
                    </svg>
                </span>
                <div>
                    <h2 className="text-xl font-bold sm:text-2xl">Rate calculator</h2>
                    <p className="text-sm text-[#DDE0FF]">Parcels, air cargo and sea freight into Nigeria.</p>
                </div>
            </div>
            <div className="p-5 sm:p-6">
                <Tabs defaultValue="parcel">
                    <TabsList aria-label="Shipping mode" className="grid h-auto w-full grid-cols-3 gap-1 rounded-xl bg-[#F3F5FF] p-1">
                        <TabsTrigger
                            value="parcel"
                            className="h-11 rounded-lg px-2 text-sm text-[#5B6675] data-[state=active]:bg-[#4043FF] data-[state=active]:text-white data-[state=active]:shadow-md"
                        >
                            <Package size={18} aria-hidden="true" />
                            Parcel
                        </TabsTrigger>
                        <TabsTrigger
                            value="air"
                            className="h-11 rounded-lg px-2 text-sm text-[#5B6675] data-[state=active]:bg-[#4043FF] data-[state=active]:text-white data-[state=active]:shadow-md"
                        >
                            <Plane size={18} aria-hidden="true" />
                            Air freight
                        </TabsTrigger>
                        <TabsTrigger
                            value="sea"
                            className="h-11 rounded-lg px-2 text-sm text-[#5B6675] data-[state=active]:bg-[#4043FF] data-[state=active]:text-white data-[state=active]:shadow-md"
                        >
                            <Ship size={18} aria-hidden="true" />
                            Sea freight
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="parcel" className="mt-5">
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-3 sm:gap-4">
                                <label className="grid min-w-0 gap-2 text-sm font-semibold text-[#14202E]">
                                    From
                                    <LocationAutocompleteInput
                                        value={pickupAddress}
                                        onChange={onPickupChange}
                                        placeholder="Pick-up address"
                                        containerClassName="w-full"
                                        className="h-[50px] w-full min-w-0 rounded-[10px] border border-[#CBD0DB] bg-white px-3 text-sm font-normal text-[#14202E] outline-none placeholder:text-[#8A94A6] focus-visible:border-[#4043FF] focus-visible:ring-2 focus-visible:ring-[#4043FF]/20"
                                        style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}
                                    />
                                </label>
                                <label className="grid min-w-0 gap-2 text-sm font-semibold text-[#14202E]">
                                    To
                                    <LocationAutocompleteInput
                                        value={deliveryAddress}
                                        onChange={onDeliveryChange}
                                        placeholder="Destination address"
                                        containerClassName="w-full"
                                        className="h-[50px] w-full min-w-0 rounded-[10px] border border-[#CBD0DB] bg-white px-3 text-sm font-normal text-[#14202E] outline-none placeholder:text-[#8A94A6] focus-visible:border-[#4043FF] focus-visible:ring-2 focus-visible:ring-[#4043FF]/20"
                                        style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}
                                    />
                                </label>
                                <label className="grid min-w-0 gap-2 text-sm font-semibold text-[#14202E]">
                                    Weight (kg)
                                    <input
                                        type="number"
                                        min="0"
                                        step="any"
                                        inputMode="decimal"
                                        placeholder="e.g. 5"
                                        className="h-[50px] w-full min-w-0 rounded-[10px] border border-[#CBD0DB] px-3 text-sm font-normal text-[#14202E] outline-none placeholder:text-[#8A94A6] focus-visible:border-[#4043FF] focus-visible:ring-2 focus-visible:ring-[#4043FF]/20"
                                        style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}
                                        value={weight}
                                        onChange={(e) => onWeightChange(e.target.value)}
                                    />
                                </label>
                                <FreightSelectField
                                    label="Package category"
                                    value={category || '__no_category__'}
                                    onValueChange={(value) => onCategoryChange(value === '__no_category__' ? '' : value)}
                                    options={[
                                        { value: '__no_category__', label: 'No specific category' },
                                        ...categories.map(({ value, label, surcharge }) => ({
                                            value,
                                            label: surcharge?.cost_per_kg
                                                ? `${label} (+${formatRate(surcharge.cost_per_kg, 'NGN')}/kg)`
                                                : label,
                                        })),
                                    ]}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3 sm:gap-4">
                                <label className="grid min-w-0 gap-2 text-sm font-semibold text-[#14202E]">
                                    Phone number
                                    <input
                                        type="tel"
                                        autoComplete="tel"
                                        placeholder="+234 906 000 7571"
                                        className="h-[50px] w-full min-w-0 rounded-[10px] border border-[#CBD0DB] px-3 text-sm font-normal text-[#14202E] outline-none placeholder:text-[#8A94A6] focus-visible:border-[#4043FF] focus-visible:ring-2 focus-visible:ring-[#4043FF]/20"
                                        style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}
                                        value={phoneNumber}
                                        onChange={(event) => setPhoneNumber(event.target.value)}
                                    />
                                </label>
                                <label className="grid min-w-0 gap-2 text-sm font-semibold text-[#14202E]">
                                    Email
                                    <input
                                        type="email"
                                        autoComplete="email"
                                        placeholder="you@example.com"
                                        className="h-[50px] w-full min-w-0 rounded-[10px] border border-[#CBD0DB] px-3 text-sm font-normal text-[#14202E] outline-none placeholder:text-[#8A94A6] focus-visible:border-[#4043FF] focus-visible:ring-2 focus-visible:ring-[#4043FF]/20"
                                        style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}
                                        value={email}
                                        onChange={(event) => setEmail(event.target.value)}
                                    />
                                </label>
                            </div>

                            <Button
                                type="button"
                                className="h-12 w-full rounded-full bg-[#4043FF] px-8 text-base font-semibold text-white hover:bg-[#3333CC]"
                                onClick={() => onCheckRates(phoneNumber, email)}
                                disabled={isCheckingRates}
                            >
                                {isCheckingRates ? 'Checking...' : 'Calculate rate'}
                            </Button>

                            {pricingResult && (
                                <Dialog open={!!pricingResult} onOpenChange={(open) => { if (!open) onClearResult?.() }}>
                                    <DialogContent className="sm:max-w-md">
                                        <DialogHeader>
                                            <DialogTitle style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}>
                                                Rate Check Result
                                            </DialogTitle>
                                        </DialogHeader>
                                        <div className="pt-2 pb-4 space-y-4">
                                            {/* Route summary */}
                                            <div className="bg-gray-50 rounded-xl p-4">
                                                <div className="flex items-start gap-3">
                                                    <div className="flex flex-col items-center">
                                                        <PickupMarkerIcon />
                                                        <div className="w-px flex-1 min-h-[2.5rem] bg-[#4043FF]/30" />
                                                        <DeliveryPinIcon />
                                                    </div>
                                                    <div className="flex-1 space-y-6">
                                                        <div>
                                                            <p className="text-xs font-semibold text-gray-500" style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}>From</p>
                                                            <p className="text-sm font-bold text-gray-900 mt-0.5" style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}>
                                                                {pickupAddress || '—'}
                                                            </p>
                                                        </div>
                                                        <div>
                                                            <p className="text-xs font-semibold text-gray-500" style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}>To</p>
                                                            <p className="text-sm font-bold text-gray-900 mt-0.5" style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}>
                                                                {deliveryAddress || '—'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Weight */}
                                            {weight && (
                                                <div className="flex items-center justify-between rounded-xl border border-gray-100 px-4 py-3">
                                                    <span className="text-sm font-semibold text-gray-600" style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}>Weight</span>
                                                    <span className="text-sm font-bold text-gray-900" style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}>
                                                        {weight} kg
                                                    </span>
                                                </div>
                                            )}

                                            {/* Price */}
                                            <div className="rounded-xl bg-[#F0F0FF] px-4 py-4 text-center">
                                                {'price' in pricingResult && pricingResult.price ? (
                                                    <div>
                                                        {/* <p className="text-xs font-semibold text-[#4043FF] mb-1" style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}>{pricingResult.pricing_type}</p> */}
                                                        <p className="text-2xl font-bold text-[#4043FF]" style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}>
                                                            {formatRate(pricingResult.price.amount, pricingResult.price.currency)}
                                                        </p>
                                                    </div>
                                                ) : pricingResult.export_price ? (
                                                    <div className="space-y-1">
                                                        {/* <p className="text-xs font-semibold text-[#4043FF] mb-1" style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}>{pricingResult.pricing_type}</p> */}
                                                        <div className="flex items-center justify-center gap-4">
                                                            <div>
                                                                <p className="text-[10px] font-semibold text-gray-500" style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}>Export</p>
                                                                <p className="text-lg font-bold text-[#4043FF]" style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}>
                                                                    {formatRate(pricingResult.export_price.amount, pricingResult.export_price.currency)}
                                                                </p>
                                                            </div>
                                                            {pricingResult.import_price && (
                                                                <div>
                                                                    <p className="text-[10px] font-semibold text-gray-500" style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}>Import</p>
                                                                    <p className="text-lg font-bold text-[#4043FF]" style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}>
                                                                        {formatRate(pricingResult.import_price.amount, pricingResult.import_price.currency)}
                                                                    </p>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                ) : null}
                                            </div>

                                            {/* Actions */}
                                            <div className="space-y-2.5">
                                                <Button
                                                    className="bg-[#4043FF] hover:bg-[#3333CC] text-white px-8 py-3 text-base font-semibold rounded-full w-full"
                                                    onClick={() => router.push('/shipment/new')}
                                                >
                                                    Request Delivery
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    className="border border-[#4043FF] text-[#4043FF] hover:bg-[#F0F0FF] px-8 py-3 text-base font-semibold rounded-full w-full"
                                                    onClick={() => onClearResult?.()}
                                                >
                                                    New Rate Check
                                                </Button>
                                            </div>
                                        </div>
                                    </DialogContent>
                                </Dialog>
                            )}
                        </div>
                    </TabsContent>

                    <TabsContent value="air" className="mt-5 space-y-4">
                        <div className="grid grid-cols-2 gap-3 sm:gap-4">
                            <FreightSelectField
                                label="Origin airport"
                                defaultValue="can"
                                options={[
                                    { value: 'can', label: 'Guangzhou (CAN)' },
                                    { value: 'pvg', label: 'Shanghai (PVG)' },
                                    { value: 'szx', label: 'Shenzhen (SZX)' },
                                    { value: 'hkg', label: 'Hong Kong (HKG)' },
                                    { value: 'dxb', label: 'Dubai (DXB)' },
                                    { value: 'lhr', label: 'London (LHR)' },
                                    { value: 'jfk', label: 'New York (JFK)' },
                                    { value: 'other', label: 'Other' },
                                ]}
                            />
                            <FreightSelectField
                                label="Destination"
                                defaultValue="los"
                                options={[
                                    { value: 'los', label: 'Lagos (LOS)' },
                                    { value: 'abv', label: 'Abuja (ABV)' },
                                    { value: 'phc', label: 'Port Harcourt (PHC)' },
                                    { value: 'kan', label: 'Kano (KAN)' },
                                ]}
                            />
                            <label className="grid min-w-0 gap-2 text-sm font-semibold text-[#14202E]">
                                Gross weight (kg)
                                <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    inputMode="decimal"
                                    placeholder="e.g. 250"
                                    className="h-[50px] min-w-0 rounded-[10px] border border-[#CBD0DB] px-3 text-sm font-normal text-[#14202E] outline-none placeholder:text-[#8A94A6] focus-visible:border-[#4043FF] focus-visible:ring-2 focus-visible:ring-[#4043FF]/20"
                                />
                            </label>
                            <label className="grid min-w-0 gap-2 text-sm font-semibold text-[#14202E]">
                                Volume (CBM)
                                <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    inputMode="decimal"
                                    placeholder="e.g. 1.2"
                                    className="h-[50px] min-w-0 rounded-[10px] border border-[#CBD0DB] px-3 text-sm font-normal text-[#14202E] outline-none placeholder:text-[#8A94A6] focus-visible:border-[#4043FF] focus-visible:ring-2 focus-visible:ring-[#4043FF]/20"
                                />
                            </label>
                        </div>
                        <p className="text-xs leading-relaxed text-[#5B6675]">
                            We charge on the higher of actual weight or volume weight (1 CBM = 167 kg).
                        </p>
                        <div className="grid grid-cols-2 gap-3 sm:gap-4">
                            <label className="grid min-w-0 gap-2 text-sm font-semibold text-[#14202E]">
                                Phone number
                                <input
                                    type="tel"
                                    autoComplete="tel"
                                    placeholder="+234 906 000 7571"
                                    className="h-[50px] min-w-0 rounded-[10px] border border-[#CBD0DB] px-3 text-sm font-normal text-[#14202E] outline-none placeholder:text-[#8A94A6] focus-visible:border-[#4043FF] focus-visible:ring-2 focus-visible:ring-[#4043FF]/20"
                                />
                            </label>
                            <label className="grid min-w-0 gap-2 text-sm font-semibold text-[#14202E]">
                                Email
                                <input
                                    type="email"
                                    autoComplete="email"
                                    placeholder="you@example.com"
                                    className="h-[50px] min-w-0 rounded-[10px] border border-[#CBD0DB] px-3 text-sm font-normal text-[#14202E] outline-none placeholder:text-[#8A94A6] focus-visible:border-[#4043FF] focus-visible:ring-2 focus-visible:ring-[#4043FF]/20"
                                />
                            </label>
                        </div>
                        <Button
                            type="button"
                            onClick={() => setAirQuoteClicked(true)}
                            className="h-12 w-full rounded-full bg-[#4043FF] text-base font-semibold text-white"
                        >
                            {airQuoteClicked ? 'Coming soon' : 'Calculate rate'}
                        </Button>
                        <p role="status" className="text-center text-xs text-[#5B6675]">
                            {airQuoteClicked
                                ? 'Air freight quoting is coming soon.'
                                : 'Air freight quotes will be available when our freight quoting service launches.'}
                        </p>
                    </TabsContent>

                    <TabsContent value="sea" className="mt-5 space-y-4">
                        <div className="grid grid-cols-2 gap-3 sm:gap-4">
                            <FreightSelectField
                                label="Port of loading"
                                defaultValue="shanghai"
                                options={[
                                    { value: 'shanghai', label: 'Shanghai, China' },
                                    { value: 'ningbo', label: 'Ningbo, China' },
                                    { value: 'shenzhen', label: 'Shenzhen, China' },
                                    { value: 'qingdao', label: 'Qingdao, China' },
                                    { value: 'antwerp', label: 'Antwerp, Belgium' },
                                    { value: 'rotterdam', label: 'Rotterdam, Netherlands' },
                                    { value: 'hamburg', label: 'Hamburg, Germany' },
                                    { value: 'jebel-ali', label: 'Jebel Ali, UAE' },
                                    { value: 'houston', label: 'Houston, USA' },
                                    { value: 'other', label: 'Other' },
                                ]}
                            />
                            <FreightSelectField
                                label="Port of discharge"
                                defaultValue="apapa"
                                options={[
                                    { value: 'apapa', label: 'Apapa, Lagos' },
                                    { value: 'tin-can', label: 'Tin Can Island, Lagos' },
                                    { value: 'lekki', label: 'Lekki Deep Sea Port, Lagos' },
                                    { value: 'onne', label: 'Onne, Port Harcourt' },
                                ]}
                            />
                        </div>
                        <fieldset className="space-y-2">
                            <legend className="text-sm font-semibold text-[#14202E]">Load type</legend>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {[
                                    ['LCL', 'Shared container'],
                                    ['20ft', 'Full container'],
                                    ['40ft', 'Full / high cube'],
                                    ['RoRo', 'Vehicles & machinery'],
                                ].map(([value, description]) => (
                                    <label key={value} className="cursor-pointer">
                                        <input
                                            type="radio"
                                            name="sea-load-type"
                                            value={value}
                                            checked={seaLoadType === value}
                                            onChange={() => setSeaLoadType(value)}
                                            className="peer sr-only"
                                        />
                                        <span className="flex min-h-[68px] flex-col items-center justify-center rounded-xl border border-[#DDE0EA] px-2 text-center transition-colors peer-checked:border-[#4043FF] peer-checked:bg-[#EEF0FF] peer-checked:shadow-[inset_0_0_0_1px_#4043FF] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#E5332A]">
                                            <b className="text-sm text-[#14202E]">{value}</b>
                                            <small className="mt-1 text-[10px] leading-tight text-[#5B6675]">{description}</small>
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                            <label className="grid min-w-0 gap-2 text-sm font-semibold text-[#14202E]">
                                Volume (CBM)
                                <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    inputMode="decimal"
                                    placeholder="e.g. 3.0"
                                    className="h-[50px] min-w-0 rounded-[10px] border border-[#CBD0DB] px-3 text-sm font-normal text-[#14202E] outline-none placeholder:text-[#8A94A6] focus-visible:border-[#4043FF] focus-visible:ring-2 focus-visible:ring-[#4043FF]/20"
                                />
                            </label>
                            <label className="grid min-w-0 gap-2 text-sm font-semibold text-[#14202E]">
                                Weight (kg)
                                <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    inputMode="decimal"
                                    placeholder="e.g. 850"
                                    className="h-[50px] min-w-0 rounded-[10px] border border-[#CBD0DB] px-3 text-sm font-normal text-[#14202E] outline-none placeholder:text-[#8A94A6] focus-visible:border-[#4043FF] focus-visible:ring-2 focus-visible:ring-[#4043FF]/20"
                                />
                            </label>
                            <div className="col-span-2 sm:col-span-1">
                                <FreightSelectField
                                    label="Cargo type"
                                    defaultValue="general"
                                    options={[
                                        { value: 'general', label: 'General' },
                                        { value: 'dangerous-goods', label: 'Dangerous goods (DG)' },
                                        { value: 'perishable', label: 'Perishable' },
                                        { value: 'vehicles', label: 'Vehicles' },
                                        { value: 'machinery', label: 'Machinery' },
                                    ]}
                                />
                            </div>
                        </div>
                        <label className="flex cursor-pointer items-center gap-2 text-sm text-[#3A4654]">
                            <input
                                type="checkbox"
                                checked={includeCustomsDelivery}
                                onChange={(event) => setIncludeCustomsDelivery(event.target.checked)}
                                className="h-5 w-5 accent-[#4043FF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4043FF]"
                            />
                            Add customs clearing and delivery in Lagos
                        </label>
                        <div className="grid grid-cols-2 gap-3 sm:gap-4">
                            <label className="grid min-w-0 gap-2 text-sm font-semibold text-[#14202E]">
                                Phone number
                                <input
                                    type="tel"
                                    autoComplete="tel"
                                    placeholder="+234 906 000 7571"
                                    className="h-[50px] min-w-0 rounded-[10px] border border-[#CBD0DB] px-3 text-sm font-normal text-[#14202E] outline-none placeholder:text-[#8A94A6] focus-visible:border-[#4043FF] focus-visible:ring-2 focus-visible:ring-[#4043FF]/20"
                                />
                            </label>
                            <label className="grid min-w-0 gap-2 text-sm font-semibold text-[#14202E]">
                                Email
                                <input
                                    type="email"
                                    autoComplete="email"
                                    placeholder="you@example.com"
                                    className="h-[50px] min-w-0 rounded-[10px] border border-[#CBD0DB] px-3 text-sm font-normal text-[#14202E] outline-none placeholder:text-[#8A94A6] focus-visible:border-[#4043FF] focus-visible:ring-2 focus-visible:ring-[#4043FF]/20"
                                />
                            </label>
                        </div>
                        <Button
                            type="button"
                            onClick={() => setSeaQuoteClicked(true)}
                            className="h-12 w-full rounded-full bg-[#4043FF] text-base font-semibold text-white"
                        >
                            {seaQuoteClicked ? 'Coming soon' : 'Calculate rate'}
                        </Button>
                        <p role="status" className="text-center text-xs text-[#5B6675]">
                            {seaQuoteClicked
                                ? 'Sea freight quoting is coming soon.'
                                : 'Sea freight quotes will be available when our freight quoting service launches.'}
                        </p>
                    </TabsContent>
                </Tabs>
                <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-[#EEF0F5] pt-4 text-xs text-[#5B6675]">
                    <span>Insurance available</span>
                    <span>Real-time tracking</span>
                    <span>220+ global destinations</span>
                </div>
            </div>
        </section>
    )
}