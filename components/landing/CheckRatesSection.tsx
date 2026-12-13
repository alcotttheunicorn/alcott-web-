'use client'

import { useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, Package, Plane, Ship } from 'lucide-react'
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

const FONT = { fontFamily: 'Urbanist, system-ui, sans-serif' }
const INPUT =
    'h-[50px] w-full min-w-0 rounded-[10px] border border-[#CBD0DB] bg-white px-3 text-sm font-normal text-[#14202E] outline-none placeholder:text-[#8A94A6] focus-visible:border-[#4043FF] focus-visible:ring-2 focus-visible:ring-[#4043FF]/20'
const LABEL = 'grid min-w-0 gap-2 text-sm font-semibold text-[#14202E]'

type DimUnit = 'cm' | 'in'
type WeightUnit = 'kg' | 'lb'

interface Dimensions {
    length: string
    width: string
    height: string
}

const EMPTY_DIMS: Dimensions = { length: '', width: '', height: '' }

function num(value: string) {
    const n = parseFloat(value)
    return Number.isFinite(n) && n > 0 ? n : 0
}

function toKg(value: string, unit: WeightUnit) {
    const n = num(value)
    return unit === 'lb' ? n * 0.45359237 : n
}

/** Volume of one piece in cubic centimetres. */
function cubicCm(dims: Dimensions, unit: DimUnit) {
    const factor = unit === 'in' ? 2.54 : 1
    return num(dims.length) * factor * num(dims.width) * factor * num(dims.height) * factor
}

function hasDims(dims: Dimensions) {
    return num(dims.length) > 0 && num(dims.width) > 0 && num(dims.height) > 0
}

function round(n: number, places = 2) {
    const f = 10 ** places
    return Math.round(n * f) / f
}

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
    ariaLabel,
}: {
    label?: string
    defaultValue?: string
    value?: string
    onValueChange?: (value: string) => void
    options: FreightSelectOption[]
    ariaLabel?: string
}) {
    const select = (
        <Select defaultValue={defaultValue} value={value} onValueChange={onValueChange}>
            <SelectTrigger
                aria-label={ariaLabel}
                className="h-[50px] w-full rounded-[10px] border-[#CBD0DB] bg-white px-3 text-sm font-normal text-[#14202E] shadow-none outline-none focus-visible:border-[#4043FF] focus-visible:ring-2 focus-visible:ring-[#4043FF]/20"
            >
                <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-xl border-[#E6E8EE] bg-white p-1.5 shadow-xl" style={FONT}>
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
    )
    if (!label) return select
    return (
        <label className={LABEL}>
            {label}
            {select}
        </label>
    )
}

/** Address box that only counts as filled once the customer picks a Google suggestion. */
function VerifiedAddressField({
    label,
    placeholder,
    value,
    verified,
    onChange,
    onVerifiedChange,
    showError,
}: {
    label: string
    placeholder: string
    value: string
    verified: boolean
    onChange: (value: string) => void
    onVerifiedChange: (verified: boolean) => void
    showError: boolean
}) {
    const invalid = showError && !verified
    return (
        <div className={LABEL}>
            <span>{label}</span>
            <LocationAutocompleteInput
                value={value}
                onChange={(next) => {
                    onChange(next)
                    onVerifiedChange(false)
                }}
                onSelect={() => onVerifiedChange(true)}
                placeholder={placeholder}
                containerClassName="w-full"
                className={`${INPUT} ${verified ? 'pr-9' : ''} ${invalid ? 'border-[#E5332A]' : ''}`}
                style={FONT}
                icon={
                    verified ? (
                        <CheckCircle2
                            size={18}
                            className="pointer-events-none absolute right-3 top-1/2 z-10 -translate-y-1/2 text-[#1E7A43]"
                            aria-label="Address verified"
                        />
                    ) : undefined
                }
            />
            {invalid && (
                <span role="alert" className="text-xs font-normal text-[#E5332A]">
                    {value.trim() ? 'Pick the address from the suggestions.' : 'Enter an address and pick it from the list.'}
                </span>
            )}
        </div>
    )
}

function WeightField({
    label,
    value,
    unit,
    onValueChange,
    onUnitChange,
    placeholder,
}: {
    label: string
    value: string
    unit: WeightUnit
    onValueChange: (v: string) => void
    onUnitChange: (u: WeightUnit) => void
    placeholder: string
}) {
    return (
        <div className={LABEL}>
            <span>{label}</span>
            <div className="grid grid-cols-[1fr_84px] gap-2">
                <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    aria-label={label}
                    placeholder={placeholder}
                    className={INPUT}
                    style={FONT}
                    value={value}
                    onChange={(e) => onValueChange(e.target.value)}
                />
                <FreightSelectField
                    ariaLabel={`${label} unit`}
                    value={unit}
                    onValueChange={(v) => onUnitChange(v as WeightUnit)}
                    options={[
                        { value: 'kg', label: 'kg' },
                        { value: 'lb', label: 'lb' },
                    ]}
                />
            </div>
        </div>
    )
}

function DimensionsField({
    label,
    dims,
    unit,
    onDimsChange,
    onUnitChange,
    hint,
}: {
    label: string
    dims: Dimensions
    unit: DimUnit
    onDimsChange: (d: Dimensions) => void
    onUnitChange: (u: DimUnit) => void
    hint?: ReactNode
}) {
    const fields: [keyof Dimensions, string][] = [
        ['length', 'L'],
        ['width', 'W'],
        ['height', 'H'],
    ]
    return (
        <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-[#14202E]">{label}</legend>
            <div className="grid grid-cols-[1fr_1fr_1fr_84px] gap-2">
                {fields.map(([key, short]) => (
                    <input
                        key={key}
                        type="number"
                        min="0"
                        step="any"
                        inputMode="decimal"
                        aria-label={`${key} in ${unit}`}
                        placeholder={short}
                        className={`${INPUT} text-center`}
                        style={FONT}
                        value={dims[key]}
                        onChange={(e) => onDimsChange({ ...dims, [key]: e.target.value })}
                    />
                ))}
                <FreightSelectField
                    ariaLabel="Dimension unit"
                    value={unit}
                    onValueChange={(v) => onUnitChange(v as DimUnit)}
                    options={[
                        { value: 'cm', label: 'cm' },
                        { value: 'in', label: 'in' },
                    ]}
                />
            </div>
            {hint && <p className="text-xs leading-relaxed text-[#5B6675]">{hint}</p>}
        </fieldset>
    )
}

function ContactFields({
    phone,
    email,
    onPhone,
    onEmail,
}: {
    phone: string
    email: string
    onPhone: (v: string) => void
    onEmail: (v: string) => void
}) {
    return (
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <label className={LABEL}>
                Phone number
                <input type="tel" autoComplete="tel" placeholder="+234 906 000 7571" className={INPUT} style={FONT} value={phone} onChange={(e) => onPhone(e.target.value)} />
            </label>
            <label className={LABEL}>
                Email
                <input type="email" autoComplete="email" placeholder="you@example.com" className={INPUT} style={FONT} value={email} onChange={(e) => onEmail(e.target.value)} />
            </label>
        </div>
    )
}

interface FreightQuote {
    mode: 'Air freight' | 'Sea freight'
    lines: [string, string][]
}

/** Freight quotes are prepared by our team: send the request on WhatsApp or by email. */
function FreightQuoteDialog({ quote, onClose }: { quote: FreightQuote | null; onClose: () => void }) {
    if (!quote) return null
    const body = [`${quote.mode} quote request`, ...quote.lines.map(([k, v]) => `${k}: ${v}`)].join('\n')
    const whatsapp = `https://wa.me/2349060007571?text=${encodeURIComponent(body)}`
    const mail = `mailto:info@alcott.com.ng?subject=${encodeURIComponent(`${quote.mode} quote request`)}&body=${encodeURIComponent(body)}`
    return (
        <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
            <DialogContent className="sm:max-w-md" style={FONT}>
                <DialogHeader>
                    <DialogTitle style={FONT}>Send your {quote.mode.toLowerCase()} request</DialogTitle>
                </DialogHeader>
                <p className="text-sm text-[#5B6675]">Our freight team prices every {quote.mode.toLowerCase()} shipment and replies with a quote, usually the same working day.</p>
                <dl className="divide-y divide-[#EEF0F5] rounded-xl border border-[#EEF0F5]">
                    {quote.lines.map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-4 px-4 py-2.5 text-sm">
                            <dt className="text-[#5B6675]">{k}</dt>
                            <dd className="text-right font-semibold text-[#14202E]">{v}</dd>
                        </div>
                    ))}
                </dl>
                <div className="grid gap-2.5 pt-1">
                    <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center justify-center rounded-full bg-[#25D366] text-base font-semibold text-white hover:bg-[#1EBE5A]">
                        Send on WhatsApp
                    </a>
                    <a href={mail} className="flex h-12 items-center justify-center rounded-full border border-[#4043FF] text-base font-semibold text-[#4043FF] hover:bg-[#F0F0FF]">
                        Send by email
                    </a>
                </div>
            </DialogContent>
        </Dialog>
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
    /** chargeableKg: the higher of actual and volume weight, in kg. */
    onCheckRates: (phoneNumber: string, email: string, chargeableKg?: number) => void
    isCheckingRates: boolean
    pricingResult: PricingResult | null
    onClearResult?: () => void
    displayCurrency: CurrencyCode
    ngnPerUsd?: number
}

const SEA_LOAD_TYPES: [string, string][] = [
    ['LCL', 'Shared container'],
    ['20ft', 'Full container'],
    ['40ft', 'Full / high cube'],
    ['RoRo', 'Vehicles & machinery'],
]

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
    const router = useRouter()
    const [phoneNumber, setPhoneNumber] = useState('')
    const [email, setEmail] = useState('')

    // Parcel
    const [pickupVerified, setPickupVerified] = useState(false)
    const [deliveryVerified, setDeliveryVerified] = useState(false)
    const [parcelWeightUnit, setParcelWeightUnit] = useState<WeightUnit>('kg')
    const [parcelDims, setParcelDims] = useState<Dimensions>(EMPTY_DIMS)
    const [parcelDimUnit, setParcelDimUnit] = useState<DimUnit>('cm')
    const [parcelTried, setParcelTried] = useState(false)
    const [parcelError, setParcelError] = useState('')

    // Air freight
    const [airFrom, setAirFrom] = useState('')
    const [airFromOk, setAirFromOk] = useState(false)
    const [airTo, setAirTo] = useState('')
    const [airToOk, setAirToOk] = useState(false)
    const [airPieces, setAirPieces] = useState('1')
    const [airWeight, setAirWeight] = useState('')
    const [airWeightUnit, setAirWeightUnit] = useState<WeightUnit>('kg')
    const [airDims, setAirDims] = useState<Dimensions>(EMPTY_DIMS)
    const [airDimUnit, setAirDimUnit] = useState<DimUnit>('cm')
    const [airTried, setAirTried] = useState(false)
    const [airError, setAirError] = useState('')

    // Sea freight
    const [seaFrom, setSeaFrom] = useState('')
    const [seaFromOk, setSeaFromOk] = useState(false)
    const [seaTo, setSeaTo] = useState('')
    const [seaToOk, setSeaToOk] = useState(false)
    const [seaLoadType, setSeaLoadType] = useState('LCL')
    const [seaContainers, setSeaContainers] = useState('1')
    const [seaPieces, setSeaPieces] = useState('1')
    const [seaWeight, setSeaWeight] = useState('')
    const [seaWeightUnit, setSeaWeightUnit] = useState<WeightUnit>('kg')
    const [seaDims, setSeaDims] = useState<Dimensions>(EMPTY_DIMS)
    const [seaDimUnit, setSeaDimUnit] = useState<DimUnit>('cm')
    const [seaCargoType, setSeaCargoType] = useState('general')
    const [includeCustomsDelivery, setIncludeCustomsDelivery] = useState(true)
    const [seaTried, setSeaTried] = useState(false)
    const [seaError, setSeaError] = useState('')

    const [freightQuote, setFreightQuote] = useState<FreightQuote | null>(null)

    const formatRate = (amount: number, sourceCurrency?: string) => {
        const source: CurrencyCode = sourceCurrency === 'USD' ? 'USD' : 'NGN'
        const converted = convertCurrency(amount, source, displayCurrency, ngnPerUsd)
        return formatCurrency(converted ?? amount, converted === null ? source : displayCurrency)
    }

    // Parcel: courier volume weight = L x W x H (cm) / 5000
    const parcelActualKg = toKg(weight, parcelWeightUnit)
    const parcelVolumeKg = hasDims(parcelDims) ? cubicCm(parcelDims, parcelDimUnit) / 5000 : 0
    const parcelChargeableKg = round(Math.max(parcelActualKg, parcelVolumeKg))

    // Air: 1 CBM = 167 kg, i.e. L x W x H (cm) / 6000
    const airPieceCount = Math.max(1, Math.floor(num(airPieces)) || 1)
    const airActualKg = toKg(airWeight, airWeightUnit)
    const airCbm = hasDims(airDims) ? (cubicCm(airDims, airDimUnit) / 1_000_000) * airPieceCount : 0
    const airVolumeKg = airCbm * 167
    const airChargeableKg = round(Math.max(airActualKg, airVolumeKg))

    const seaIsFcl = seaLoadType === '20ft' || seaLoadType === '40ft'
    const seaPieceCount = Math.max(1, Math.floor(num(seaPieces)) || 1)
    const seaCbm = hasDims(seaDims) ? (cubicCm(seaDims, seaDimUnit) / 1_000_000) * seaPieceCount : 0
    const seaActualKg = toKg(seaWeight, seaWeightUnit)

    const dimsText = (dims: Dimensions, unit: DimUnit) => `${dims.length} × ${dims.width} × ${dims.height} ${unit}`
    const weightText = (value: string, unit: WeightUnit) => `${value} ${unit}${unit === 'lb' ? ` (${round(toKg(value, unit))} kg)` : ''}`

    const handleParcelQuote = () => {
        setParcelTried(true)
        setParcelError('')
        if (!pickupVerified || !deliveryVerified) return
        if (parcelActualKg <= 0) {
            setParcelError('Enter the weight of the parcel.')
            return
        }
        const anyDim = num(parcelDims.length) || num(parcelDims.width) || num(parcelDims.height)
        if (anyDim && !hasDims(parcelDims)) {
            setParcelError('Enter all three dimensions, or leave them empty.')
            return
        }
        onCheckRates(phoneNumber, email, parcelChargeableKg)
    }

    const handleAirQuote = () => {
        setAirTried(true)
        setAirError('')
        if (!airFromOk || !airToOk) return
        if (airActualKg <= 0) return setAirError('Enter the total gross weight.')
        if (!hasDims(airDims)) return setAirError('Enter the length, width and height of one piece.')
        setFreightQuote({
            mode: 'Air freight',
            lines: [
                ['From', airFrom],
                ['To', airTo],
                ['Pieces', String(airPieceCount)],
                ['Size per piece', dimsText(airDims, airDimUnit)],
                ['Total gross weight', weightText(airWeight, airWeightUnit)],
                ['Total volume', `${round(airCbm, 3)} CBM`],
                ['Chargeable weight', `${airChargeableKg} kg`],
                ...(phoneNumber ? [['Phone', phoneNumber] as [string, string]] : []),
                ...(email ? [['Email', email] as [string, string]] : []),
            ],
        })
    }

    const handleSeaQuote = () => {
        setSeaTried(true)
        setSeaError('')
        if (!seaFromOk || !seaToOk) return
        if (seaActualKg <= 0) return setSeaError('Enter the total gross weight.')
        if (!seaIsFcl && !hasDims(seaDims)) return setSeaError('Enter the length, width and height of one piece.')
        const cargoLabel = SEA_CARGO_TYPES.find((c) => c.value === seaCargoType)?.label ?? seaCargoType
        setFreightQuote({
            mode: 'Sea freight',
            lines: [
                ['From', seaFrom],
                ['To', seaTo],
                ['Load type', seaLoadType],
                ...(seaIsFcl
                    ? [['Containers', String(Math.max(1, Math.floor(num(seaContainers)) || 1))] as [string, string]]
                    : [
                          ['Pieces', String(seaPieceCount)] as [string, string],
                          ['Size per piece', dimsText(seaDims, seaDimUnit)] as [string, string],
                          ['Total volume', `${round(seaCbm, 3)} CBM`] as [string, string],
                      ]),
                ['Total gross weight', weightText(seaWeight, seaWeightUnit)],
                ['Cargo type', cargoLabel],
                ['Customs clearing and delivery', includeCustomsDelivery ? 'Yes' : 'No'],
                ...(phoneNumber ? [['Phone', phoneNumber] as [string, string]] : []),
                ...(email ? [['Email', email] as [string, string]] : []),
            ],
        })
    }

    const tabClass =
        'h-11 rounded-lg px-2 text-sm text-[#5B6675] data-[state=active]:bg-[#4043FF] data-[state=active]:text-white data-[state=active]:shadow-md'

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
                    <h2 className="text-xl font-bold sm:text-2xl">Get a quote</h2>
                    <p className="text-sm text-[#DDE0FF]">Parcels, air cargo and sea freight into Nigeria.</p>
                </div>
            </div>
            <div className="p-5 sm:p-6">
                <Tabs defaultValue="parcel">
                    <TabsList aria-label="Shipping mode" className="grid h-auto w-full grid-cols-3 gap-1 rounded-xl bg-[#F3F5FF] p-1">
                        <TabsTrigger value="parcel" className={tabClass}>
                            <Package size={18} aria-hidden="true" />
                            Parcel
                        </TabsTrigger>
                        <TabsTrigger value="air" className={tabClass}>
                            <Plane size={18} aria-hidden="true" />
                            Air freight
                        </TabsTrigger>
                        <TabsTrigger value="sea" className={tabClass}>
                            <Ship size={18} aria-hidden="true" />
                            Sea freight
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="parcel" className="mt-5">
                        <div className="space-y-4">
                            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                                <VerifiedAddressField
                                    label="From"
                                    placeholder="Pick-up address"
                                    value={pickupAddress}
                                    verified={pickupVerified}
                                    onChange={onPickupChange}
                                    onVerifiedChange={setPickupVerified}
                                    showError={parcelTried}
                                />
                                <VerifiedAddressField
                                    label="To"
                                    placeholder="Destination address"
                                    value={deliveryAddress}
                                    verified={deliveryVerified}
                                    onChange={onDeliveryChange}
                                    onVerifiedChange={setDeliveryVerified}
                                    showError={parcelTried}
                                />
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                                <WeightField
                                    label="Weight"
                                    value={weight}
                                    unit={parcelWeightUnit}
                                    onValueChange={onWeightChange}
                                    onUnitChange={setParcelWeightUnit}
                                    placeholder="e.g. 5"
                                />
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
                            <DimensionsField
                                label="Dimensions (length × width × height)"
                                dims={parcelDims}
                                unit={parcelDimUnit}
                                onDimsChange={setParcelDims}
                                onUnitChange={setParcelDimUnit}
                                hint={
                                    parcelVolumeKg > 0
                                        ? `Volume weight ${round(parcelVolumeKg)} kg. We charge on ${parcelChargeableKg} kg, the higher of actual and volume weight.`
                                        : 'Optional for small parcels. We charge on the higher of actual weight or volume weight (L × W × H in cm ÷ 5000).'
                                }
                            />
                            <ContactFields phone={phoneNumber} email={email} onPhone={setPhoneNumber} onEmail={setEmail} />
                            {parcelError && <p role="alert" className="text-sm text-[#E5332A]">{parcelError}</p>}

                            <Button
                                type="button"
                                className="h-12 w-full rounded-full bg-[#4043FF] px-8 text-base font-semibold text-white hover:bg-[#3333CC]"
                                onClick={handleParcelQuote}
                                disabled={isCheckingRates}
                            >
                                {isCheckingRates ? 'Getting quote...' : 'Get quote'}
                            </Button>

                            {pricingResult && (
                                <Dialog open={!!pricingResult} onOpenChange={(open) => { if (!open) onClearResult?.() }}>
                                    <DialogContent className="sm:max-w-md">
                                        <DialogHeader>
                                            <DialogTitle style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}>
                                                Your quote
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
                                                    <span className="text-sm font-semibold text-gray-600" style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}>Chargeable weight</span>
                                                    <span className="text-sm font-bold text-gray-900" style={{ fontFamily: 'Urbanist, system-ui, sans-serif' }}>
                                                        {parcelChargeableKg} kg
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
                                                    New quote
                                                </Button>
                                            </div>
                                        </div>
                                    </DialogContent>
                                </Dialog>
                            )}
                        </div>
                    </TabsContent>

                    <TabsContent value="air" className="mt-5 space-y-4">
                        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                            <VerifiedAddressField
                                label="From"
                                placeholder="Pick-up address abroad"
                                value={airFrom}
                                verified={airFromOk}
                                onChange={setAirFrom}
                                onVerifiedChange={setAirFromOk}
                                showError={airTried}
                            />
                            <VerifiedAddressField
                                label="To"
                                placeholder="Delivery address"
                                value={airTo}
                                verified={airToOk}
                                onChange={setAirTo}
                                onVerifiedChange={setAirToOk}
                                showError={airTried}
                            />
                        </div>
                        <div className="grid grid-cols-[110px_1fr] gap-3 sm:gap-4">
                            <label className={LABEL}>
                                Pieces
                                <input type="number" min="1" step="1" inputMode="numeric" className={INPUT} style={FONT} value={airPieces} onChange={(e) => setAirPieces(e.target.value)} />
                            </label>
                            <WeightField label="Total gross weight" value={airWeight} unit={airWeightUnit} onValueChange={setAirWeight} onUnitChange={setAirWeightUnit} placeholder="e.g. 250" />
                        </div>
                        <DimensionsField
                            label="Size of one piece (length × width × height)"
                            dims={airDims}
                            unit={airDimUnit}
                            onDimsChange={setAirDims}
                            onUnitChange={setAirDimUnit}
                            hint={
                                airCbm > 0
                                    ? `${round(airCbm, 3)} CBM in total, volume weight ${round(airVolumeKg)} kg. Chargeable weight: ${airChargeableKg} kg.`
                                    : 'We charge on the higher of actual weight or volume weight (1 CBM = 167 kg).'
                            }
                        />
                        <ContactFields phone={phoneNumber} email={email} onPhone={setPhoneNumber} onEmail={setEmail} />
                        {airError && <p role="alert" className="text-sm text-[#E5332A]">{airError}</p>}
                        <Button type="button" onClick={handleAirQuote} className="h-12 w-full rounded-full bg-[#4043FF] text-base font-semibold text-white hover:bg-[#3333CC]">
                            Get quote
                        </Button>
                        <p className="text-center text-xs text-[#5B6675]">Our freight team prices air cargo and replies with your quote.</p>
                    </TabsContent>

                    <TabsContent value="sea" className="mt-5 space-y-4">
                        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                            <VerifiedAddressField
                                label="From"
                                placeholder="Pick-up address abroad"
                                value={seaFrom}
                                verified={seaFromOk}
                                onChange={setSeaFrom}
                                onVerifiedChange={setSeaFromOk}
                                showError={seaTried}
                            />
                            <VerifiedAddressField
                                label="To"
                                placeholder="Delivery address"
                                value={seaTo}
                                verified={seaToOk}
                                onChange={setSeaTo}
                                onVerifiedChange={setSeaToOk}
                                showError={seaTried}
                            />
                        </div>
                        <fieldset className="space-y-2">
                            <legend className="text-sm font-semibold text-[#14202E]">Load type</legend>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {SEA_LOAD_TYPES.map(([value, description]) => (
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
                        <div className="grid grid-cols-[110px_1fr] gap-3 sm:gap-4">
                            {seaIsFcl ? (
                                <label className={LABEL}>
                                    Containers
                                    <input type="number" min="1" step="1" inputMode="numeric" className={INPUT} style={FONT} value={seaContainers} onChange={(e) => setSeaContainers(e.target.value)} />
                                </label>
                            ) : (
                                <label className={LABEL}>
                                    {seaLoadType === 'RoRo' ? 'Units' : 'Pieces'}
                                    <input type="number" min="1" step="1" inputMode="numeric" className={INPUT} style={FONT} value={seaPieces} onChange={(e) => setSeaPieces(e.target.value)} />
                                </label>
                            )}
                            <WeightField label="Total gross weight" value={seaWeight} unit={seaWeightUnit} onValueChange={setSeaWeight} onUnitChange={setSeaWeightUnit} placeholder="e.g. 850" />
                        </div>
                        {!seaIsFcl && (
                            <DimensionsField
                                label={seaLoadType === 'RoRo' ? 'Size of one vehicle or machine (length × width × height)' : 'Size of one piece (length × width × height)'}
                                dims={seaDims}
                                unit={seaDimUnit}
                                onDimsChange={setSeaDims}
                                onUnitChange={setSeaDimUnit}
                                hint={seaCbm > 0 ? `${round(seaCbm, 3)} CBM in total.` : 'We work out the volume (CBM) from the size and number of pieces.'}
                            />
                        )}
                        <FreightSelectField
                            label="Cargo type"
                            value={seaCargoType}
                            onValueChange={setSeaCargoType}
                            options={SEA_CARGO_TYPES}
                        />
                        <label className="flex cursor-pointer items-center gap-2 text-sm text-[#3A4654]">
                            <input
                                type="checkbox"
                                checked={includeCustomsDelivery}
                                onChange={(event) => setIncludeCustomsDelivery(event.target.checked)}
                                className="h-5 w-5 accent-[#4043FF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4043FF]"
                            />
                            Add customs clearing and delivery
                        </label>
                        <ContactFields phone={phoneNumber} email={email} onPhone={setPhoneNumber} onEmail={setEmail} />
                        {seaError && <p role="alert" className="text-sm text-[#E5332A]">{seaError}</p>}
                        <Button type="button" onClick={handleSeaQuote} className="h-12 w-full rounded-full bg-[#4043FF] text-base font-semibold text-white hover:bg-[#3333CC]">
                            Get quote
                        </Button>
                        <p className="text-center text-xs text-[#5B6675]">Our freight team prices sea freight and replies with your quote.</p>
                    </TabsContent>
                </Tabs>
                <FreightQuoteDialog quote={freightQuote} onClose={() => setFreightQuote(null)} />
                <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-[#EEF0F5] pt-4 text-xs text-[#5B6675]">
                    <span>Insurance available</span>
                    <span>Real-time tracking</span>
                    <span>220+ global destinations</span>
                </div>
            </div>
        </section>
    )
}

const SEA_CARGO_TYPES: FreightSelectOption[] = [
    { value: 'general', label: 'General' },
    { value: 'dangerous-goods', label: 'Dangerous goods (DG)' },
    { value: 'perishable', label: 'Perishable' },
    { value: 'vehicles', label: 'Vehicles' },
    { value: 'machinery', label: 'Machinery' },
]
