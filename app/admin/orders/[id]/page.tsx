'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { toast } from '@/components/ui/use-toast'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { OrderInfoBar } from '@/components/admin/OrderInfoBar'
import { DetailInfoCard } from '@/components/admin/DetailInfoCard'
import { ActionsCard, type CompleteMethod } from '@/components/admin/ActionsCard'
import { DeliveryInfoCard } from '@/components/admin/DeliveryInfoCard'
import { CustomerDocumentsPanel } from '@/components/admin/CustomerDocumentsPanel'
import { EventLogCard } from '@/components/admin/EventLogCard'
import { CarriersCard } from '@/components/admin/CarriersCard'
import { FinanceCard } from '@/components/admin/FinanceCard'
import { SpecialPriceCard } from '@/components/admin/SpecialPriceCard'
import { EmptyState } from '@/components/shared/EmptyState'
import { OrderDetailSkeleton } from '@/components/shared/skeletons'
import { LocationAutocompleteInput } from '@/components/ui/location-autocomplete-input'
import {
  useAdminShipment,
  useAdminShipmentEvents,
  useAdminEvents,
  useCompleteAdminShipment,
  useStartProcessingShipment,
  useDeliverShipment,
  useCancelAdminShipment,
  useAppendShipmentEvent,
  useUpdateAdminShipment,
} from '@/hooks/use-admin'

function mapStatusToBadge(status: string | undefined): string {
  switch (status) {
    case 'ON_PROCESS': return 'on_process'
    case 'DELIVERED': return 'delivered'
    case 'CANCELLED': return 'canceled'
    case 'UNPAID': return 'initiated'
    case 'SUBMITTED': return 'pending'
    default: return status ? status.toLowerCase().replace(/_/g, ' ') : 'pending'
  }
}

function fmtDate(value: unknown): string {
  if (typeof value !== 'string' || !value) return '--:--'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function str(value: unknown, fallback = '—'): string {
  if (typeof value === 'string' && value.trim()) return value
  if (typeof value === 'number' && !Number.isNaN(value)) return String(value)
  return fallback
}

function getField(obj: Record<string, unknown> | undefined, key: string): unknown {
  return obj?.[key]
}

export default function OrderDetailsPage() {
  const params = useParams()
  const orderId = params.id as string

  const { data: shipment, isLoading, error: queryError } = useAdminShipment(orderId)
  const { data: events = [] } = useAdminShipmentEvents(orderId)
  const { data: eventsResponse } = useAdminEvents({ limit: 50 })
  const catalogEvents = eventsResponse?.data?.events ?? []

  const startProcessing = useStartProcessingShipment()
  const markDelivered = useDeliverShipment()
  const cancelOrder = useCancelAdminShipment()
  const completeOrder = useCompleteAdminShipment()
  const appendEvent = useAppendShipmentEvent()
  const updateShipment = useUpdateAdminShipment()

  const [showEventForm, setShowEventForm] = useState(false)
  const [selectedEventId, setSelectedEventId] = useState('')
  const [location, setLocation] = useState('')
  const [eventTimestamp, setEventTimestamp] = useState('')

  const busy =
    startProcessing.isPending ||
    markDelivered.isPending ||
    cancelOrder.isPending ||
    completeOrder.isPending ||
    appendEvent.isPending ||
    updateShipment.isPending

  const handleError = (err: unknown) => {
    const e = err as { response?: { data?: { message?: string } }; message?: string }
    toast({ title: 'Action failed', description: e?.response?.data?.message || e?.message || 'Could not update this order.' })
  }

  const handleStartProcessing = async () => {
    try {
      await startProcessing.mutateAsync(orderId)
      toast({ title: 'Order updated', description: 'Shipment is now ON_PROCESS.' })
    } catch (err) {
      handleError(err)
    }
  }

  const handleDeliver = async () => {
    try {
      await markDelivered.mutateAsync(orderId)
      toast({ title: 'Order updated', description: 'Shipment marked as delivered.' })
    } catch (err) {
      handleError(err)
    }
  }

  const handleCancel = async () => {
    try {
      const res = await cancelOrder.mutateAsync(orderId)
      const refund = res?.refund
      const description = refund
        ? `NGN ${Number(refund.amount).toLocaleString()} refunded to the customer's wallet (${refund.payment_method}).`
        : 'Order cancelled. No payment had been taken, so there was nothing to refund.'
      toast({ title: 'Order cancelled', description })
    } catch (err) {
      handleError(err)
    }
  }

  const handleComplete = async (method: CompleteMethod) => {
    try {
      const res = await completeOrder.mutateAsync({ id: orderId, payment_method: method })
      const checkoutUrl = method === 'CARD' ? (res as { data?: { authorization_url?: string } })?.data?.authorization_url : undefined
      if (checkoutUrl) window.open(checkoutUrl, '_blank')
      toast({
        title: 'Order completed',
        description: method === 'CARD' ? 'Paystack checkout opened for this order.' : 'Shipment moved to SUBMITTED.',
      })
    } catch (err) {
      handleError(err)
    }
  }

  const handleAppendEvent = async () => {
    if (!selectedEventId || !location.trim()) {
      toast({ title: 'Missing details', description: 'Pick an event and enter a location.' })
      return
    }
    // Timestamp is optional; when left blank the backend stamps the event "now".
    let timestamp: string | undefined
    if (eventTimestamp) {
      const parsed = new Date(eventTimestamp)
      if (Number.isNaN(parsed.getTime())) {
        toast({ title: 'Invalid time', description: 'Enter a valid date and time, or leave it blank.' })
        return
      }
      timestamp = parsed.toISOString()
    }
    try {
      await appendEvent.mutateAsync({ id: orderId, event_id: selectedEventId, location: location.trim(), timestamp })
      toast({ title: 'Event added', description: 'Event appended to the timeline.' })
      setShowEventForm(false)
      setSelectedEventId('')
      setLocation('')
      setEventTimestamp('')
    } catch (err) {
      handleError(err)
    }
  }

  const handleSaveDelivery = async (values: { estimatedDate: string }) => {
    try {
      await updateShipment.mutateAsync({
        id: orderId,
        estimated_delivery_date: values.estimatedDate,
      })
      toast({ title: 'Delivery date updated', description: 'Estimated delivery date saved.' })
    } catch (err) {
      handleError(err)
    }
  }

  const handleSaveFinance = async (values: { amountPaid: number; paymentMethod: string; paymentStatus: string; cost: number }) => {
    try {
      await updateShipment.mutateAsync({
        id: orderId,
        price: values.amountPaid,
        payment_method: values.paymentMethod,
        payment_status: values.paymentStatus,
        cost: values.cost,
      })
      toast({ title: 'Finance updated', description: 'Payment details saved.' })
    } catch (err) {
      handleError(err)
    }
  }

  if (isLoading) {
    return (
      <div className="p-6">
        <OrderDetailSkeleton />
      </div>
    )
  }

  if (!shipment) {
    const notFound = (queryError as { response?: { status?: number } } | null | undefined)?.response?.status === 404
    return (
      <div className="p-6">
        <AdminPageHeader title="ORDERS DETAILS" backHref="/admin/orders" />
      <CreatedNotice />
        <EmptyState message={notFound ? 'Order not found.' : 'Could not load this order.'} />
      </div>
    )
  }

  const paid = ['SUBMITTED', 'ON_PROCESS', 'DELIVERED'].includes(shipment.status ?? '')
  const paymentStatus = str(getField(shipment, 'payment_status'), paid ? 'PAID' : 'UNPAID')

  const estimatedDeliveryDate = shipment.estimated_delivery_date ?? ''

  const senderCity = str(shipment.sender_city, '').trim()
  const senderAddress = senderCity && !(shipment.sender_address?.includes(senderCity))
    ? `${senderCity}, ${str(shipment.sender_address)}`
    : str(shipment.sender_address)

  const receiverCity = str(shipment.receiver_city, '').trim()
  const receiverAddress = receiverCity && !(shipment.receiver_address?.includes(receiverCity))
    ? `${receiverCity}, ${str(shipment.receiver_address)}`
    : str(shipment.receiver_address)

  const dims = [
    typeof shipment.package_length === 'number' ? `${shipment.package_length}cm` : null,
    typeof shipment.package_width === 'number' ? `${shipment.package_width}cm` : null,
    typeof shipment.package_height === 'number' ? `${shipment.package_height}cm` : null,
  ].filter(Boolean).join(' × ')

  const paymentMethod = str(shipment.payment_method, '')
  const cost = typeof shipment.cost === 'number' ? shipment.cost : Number(shipment.cost) || 0
  const profit = (paid ? shipment.price ?? 0 : 0) - Math.abs(cost)

  // Staff see where each update came from; the customer only sees name, place and time.
  const SOURCE_LABEL: Record<string, string> = { CARRIER: 'from carrier', EMAIL: 'from carrier email' }
  const eventLog = events.map((e) => {
    const row = e as unknown as Record<string, unknown>
    const place = typeof row.location === 'string' && row.location ? ` · ${row.location}` : ''
    const source = typeof row.source === 'string' ? SOURCE_LABEL[row.source] : undefined
    const raw = typeof row.carrier_text === 'string' && row.carrier_text ? ` (“${row.carrier_text}”)` : ''
    return {
      event: `${str(e.event_name, str(e.event_id))}${place}`,
      time: `${fmtDate(e.created_at)}${source ? ` · ${source}${raw}` : ''}`,
    }
  })

  return (
    <div className="p-6">
      <AdminPageHeader title={shipment.tracking_id ? `Order ${shipment.tracking_id}` : 'Order details'} backHref="/admin/orders">
        <Link href={`/admin-print/labels?ids=${shipment.id}`} target="_blank" className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-[#D5D9E2] bg-white px-4 text-sm font-semibold text-[#14202E] hover:bg-[#F7F8FB]">Print 4×6 label</Link>
      </AdminPageHeader>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 space-y-6">
          <OrderInfoBar
            charge={shipment.price ?? 0}
            currency="NGN"
            orderId={shipment.tracking_id ?? null}
            status={mapStatusToBadge(shipment.status)}
            submittedAt={fmtDate(shipment.created_at)}
            processingStart={fmtDate(getField(shipment, 'processing_started_at'))}
            processingEnd={fmtDate(getField(shipment, 'processing_ended_at'))}
          />
          <DetailInfoCard title="Sender" fields={[
            { label: 'Sender name', value: str(shipment.sender_name) },
            { label: 'Sender phone', value: str(shipment.sender_phone_number) },
            { label: 'Sender email', value: str(shipment.sender_email) },
            { label: 'Sender address', value: senderAddress },
          ]} />
          <DetailInfoCard title="Receiver" fields={[
            { label: 'Receiver name', value: str(shipment.receiver_name) },
            { label: 'Receiver phone', value: str(shipment.receiver_phone_number) },
            { label: 'Receiver email', value: str(shipment.receiver_email) },
            { label: 'Receiver address', value: receiverAddress },
          ]} />
          <DetailInfoCard title="Package" fields={[
            { label: 'Package category', value: str(shipment.package_category) },
            { label: 'Package description', value: str(shipment.package_description) },
            { label: 'Package weight', value: typeof shipment.package_weight === 'number' ? `${shipment.package_weight} kg` : '—' },
            { label: 'Package dimensions', value: dims || '—' },
            { label: 'Declared value', value: typeof shipment.shipment_value === 'number' ? `${shipment.shipment_value.toLocaleString()} ${shipment.shipment_value_currency ?? 'NGN'}` : '—' },
            { label: 'Price', value: typeof shipment.price === 'number' ? `NGN ${shipment.price.toLocaleString()}${typeof shipment.list_price === 'number' ? ` (special price · normal NGN ${shipment.list_price.toLocaleString()})` : ''}` : '—' },
          ]} />
          <CarriersCard shipmentId={orderId} />
        </div>

        <div className="w-full lg:w-80 space-y-6">
          <SpecialPriceCard shipment={shipment as unknown as { id: string; status: string; price: number; list_price?: number | null; price_note?: string | null }} />
          <ActionsCard
            status={shipment.status}
            disabled={busy}
            onStartProcessing={handleStartProcessing}
            onDeliver={handleDeliver}
            onCancel={handleCancel}
            onComplete={handleComplete}
          />
          <DeliveryInfoCard
            estimatedDate={estimatedDeliveryDate}
            editable
            disabled={busy}
            onSave={handleSaveDelivery}
          />
          <EventLogCard events={eventLog} onNewEvent={() => setShowEventForm((prev) => !prev)} />

          {showEventForm && (
            <div className="bg-[#F6F7FB] border border-[#E6E8EE] rounded-lg p-4 space-y-3">
              <h4 className="text-xs font-bold text-[#14202E] uppercase">Add Event</h4>
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-[#14202E] focus:outline-none focus:ring-2 focus:ring-[#4043FF] focus:border-transparent"
              >
                <option value="">Select event…</option>
                {catalogEvents.map((e) => (
                  <option key={e.id ?? e.name ?? 'event'} value={e.id ?? ''}>
                    {str(e.name)}
                  </option>
                ))}
              </select>
              <LocationAutocompleteInput
                value={location}
                onChange={setLocation}
                placeholder="Location"
                className="w-full h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-[#14202E] focus:outline-none focus:ring-2 focus:ring-[#4043FF] focus:border-transparent"
              />
              <div>
                <label className="block text-xs font-semibold text-[#5B6675] mb-1">
                  Timestamp <span className="text-[#8A94A6] font-normal">(optional — defaults to now)</span>
                </label>
                <input
                  type="datetime-local"
                  value={eventTimestamp}
                  onChange={(e) => setEventTimestamp(e.target.value)}
                  className="w-full h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-[#14202E] focus:outline-none focus:ring-2 focus:ring-[#4043FF] focus:border-transparent"
                />
              </div>
              <button
                onClick={handleAppendEvent}
                disabled={busy}
                className="w-full h-10 rounded-md bg-[#4043FF] text-white text-sm font-semibold hover:bg-[#3333CC] transition-colors disabled:opacity-50"
              >
                Add Event
              </button>
            </div>
          )}

          <FinanceCard
            amountPaid={paid && typeof shipment.price === 'number' ? shipment.price : 0}
            paymentMethod={paymentMethod}
            paymentStatus={paymentStatus.toUpperCase()}
            cost={cost}
            profit={profit}
            currency="NGN"
            editable
            disabled={busy}
            onSave={handleSaveFinance}
          />

          {(Boolean(shipment.insured) || Boolean(shipment.pickup_date)) && (
            <div className="rounded-2xl border border-[#E6E8EE] bg-white p-4 text-sm lg:p-5">
              <h3 className="text-sm font-bold text-[#14202E]">Pick-up and insurance</h3>
              {typeof shipment.pickup_date === 'string' && shipment.pickup_date && (
                <p className="mt-2 text-[#3A4654]">
                  Pick-up: <b>{new Date(shipment.pickup_date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}</b>
                  {shipment.pickup_window ? ` · ${String(shipment.pickup_window).replace('-', '–')}` : ''}
                </p>
              )}
              {typeof shipment.pickup_instructions === 'string' && shipment.pickup_instructions && (
                <p className="mt-1 text-[#3A4654]">Rider note: {shipment.pickup_instructions}</p>
              )}
              {Boolean(shipment.insured) && (
                <p className="mt-2 text-[#3A4654]">
                  Insured · fee ₦{Number(shipment.insurance_fee || 0).toLocaleString()} on a declared value of {Number(shipment.shipment_value || 0).toLocaleString()} {String(shipment.shipment_value_currency || 'NGN')} (included in the price)
                </p>
              )}
            </div>
          )}

          <CustomerDocumentsPanel shipmentId={String(shipment.id)} />
        </div>
      </div>
    </div>
  )
}
/** Shows the message from the create-order page once, after it redirects here. */
function CreatedNotice() {
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => {
    try {
      const m = window.sessionStorage.getItem('admin-order-created')
      if (m) { setMsg(m); window.sessionStorage.removeItem('admin-order-created') }
    } catch { /* ignore */ }
  }, [])
  if (!msg) return null
  return <p role="status" className="mb-4 rounded-xl bg-[#E6F4EC] p-3 text-sm text-[#1E6B3C]">{msg}</p>
}
