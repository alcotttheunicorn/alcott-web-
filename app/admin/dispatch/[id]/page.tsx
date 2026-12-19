'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'
import PointsMapLazy, { type MapPoint } from '@/components/maps/PointsMapLazy'
import { ABTN, ABTN_OUTLINE, ACARD, AINPUT, Notice } from '@/components/admin/ui'
import { Chip, JobPill, ago, clock, usePoll } from '@/components/admin/riders/shared'
import { naira } from '@/components/dashboard/ui'
import { apiErrorMessage } from '@/lib/api/dashboard-api'
import { adminRidersApi, VEHICLE } from '@/lib/api/admin-riders-api'

const CAN_ASSIGN = ['WAITING', 'OFFERED', 'ACCEPTED', 'AT_PICKUP']

export default function AssignRiderPage() {
  const { id } = useParams<{ id: string }>()
  const { data, error, reload } = usePoll(() => adminRidersApi.job(id), 10000, [id])
  const [pick, setPick] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  const job = data?.job
  const riders = data?.riders || []
  const max = data?.settings.max_active_jobs ?? 3

  const points = useMemo<MapPoint[]>(() => {
    if (!job) return []
    const p: MapPoint[] = []
    if (job.pickup) p.push({ id: 'pickup', ...job.pickup, kind: 'pickup', label: 'Pick-up' })
    if (job.dropoff) p.push({ id: 'drop', ...job.dropoff, kind: job.kind === 'LOCAL' ? 'dropoff' : 'hub', label: job.kind === 'LOCAL' ? 'Drop-off' : 'Hub' })
    for (const r of riders) if (r.online && r.location) p.push({ id: r.id, lat: r.location.lat, lng: r.location.lng, kind: r.active_jobs ? 'rider' : 'idle', label: r.name, onClick: () => setPick(r.id) })
    if (job.rider?.location && !riders.some((r) => r.id === job.rider?.id && r.online)) p.push({ id: 'assigned', lat: job.rider.location.lat, lng: job.rider.location.lng, kind: 'rider', label: job.rider.name })
    return p
  }, [job, riders])

  const run = async (key: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(key)
    setMsg(null)
    try {
      await fn()
      setMsg({ kind: 'ok', text: ok })
      await reload()
    } catch (e) {
      setMsg({ kind: 'error', text: e instanceof Error && !('response' in e) ? e.message : apiErrorMessage(e) })
    } finally {
      setBusy('')
    }
  }

  if (!job) {
    return <div className="p-4 lg:p-8">{error ? <Notice kind="error">{apiErrorMessage(error)}</Notice> : <p className="text-sm text-[#5B6675]">Loading…</p>}</div>
  }

  const ref = job.shipment?.tracking_id || job.id.slice(0, 8).toUpperCase()
  const chosen = riders.find((r) => r.id === pick)
  const canAssign = CAN_ASSIGN.includes(job.status)

  return (
    <div className="p-4 lg:p-8">
      <div className="mb-6 flex flex-wrap items-start gap-3">
        <Link href="/admin/dispatch" aria-label="Back to dispatch" className="flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-[#E6E8EE] bg-white"><ChevronLeft size={18} /></Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold">{canAssign && !job.rider ? 'Assign a rider' : 'Rider job'} · {ref}</h1>
          <p className="text-sm text-[#5B6675]">{canAssign ? "Pick a rider for this delivery. They're notified and it's added to their trip." : 'Follow this delivery and check its proof.'}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <JobPill status={job.status} />
          <Chip tone={job.kind === 'LOCAL' ? 'blue' : 'orange'}>{job.kind === 'LOCAL' ? 'Within Lagos' : `To hub → ${job.shipment?.receiver_city}`}</Chip>
          {job.urgent && <Chip tone="red">Urgent</Chip>}
        </div>
      </div>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}

      <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
        <div className="space-y-4">
          <div className={`${ACARD} p-5 text-sm`}>
            <h2 className="mb-3 text-base font-bold">Order</h2>
            <dl className="grid grid-cols-[96px_1fr] gap-x-3 gap-y-2">
              <dt className="text-[#5B6675]">Pick-up</dt><dd className="font-semibold">{job.pickup_address}</dd>
              <dt className="text-[#5B6675]">Drop-off</dt><dd className="font-semibold">{job.dropoff_address}</dd>
              <dt className="text-[#5B6675]">Sender</dt><dd>{job.shipment?.sender_name} · <a className="text-[#3D47F2]" href={`tel:${job.shipment?.sender_phone_number}`}>{job.shipment?.sender_phone_number}</a></dd>
              {job.kind === 'LOCAL' && <><dt className="text-[#5B6675]">Receiver</dt><dd>{job.shipment?.receiver_name} · <a className="text-[#3D47F2]" href={`tel:${job.shipment?.receiver_phone_number}`}>{job.shipment?.receiver_phone_number}</a></dd></>}
              <dt className="text-[#5B6675]">Package</dt><dd className="capitalize">{job.shipment?.package_category?.toLowerCase().replace(/_/g, ' ')} · {job.shipment?.package_weight} kg{job.actual_weight ? ` (rider: ${job.actual_weight} kg)` : ''}</dd>
              <dt className="text-[#5B6675]">Customer paid</dt><dd className="font-semibold text-[#1E7A43]">{naira(job.fare)} · paid in full</dd>
              <dt className="text-[#5B6675]">Rider pay</dt><dd className="font-semibold">{naira(job.rider_pay)}{job.kind === 'TO_HUB' ? ' hub drop-off' : ''}</dd>
              <dt className="text-[#5B6675]">Codes</dt><dd>Pick-up <b>{job.pickup_code}</b>{job.kind === 'LOCAL' && <> · Delivery <b>{job.delivery_code}</b></>}</dd>
            </dl>
            {job.shipment && <Link href={`/admin/orders/${job.shipment.id}`} className="mt-3 inline-block text-sm font-semibold text-[#3D47F2]">Open order (cancel or refund there)</Link>}
          </div>
          {job.waiting_minutes != null && job.waiting_minutes >= 10 && (
            <div className="rounded-2xl bg-[#FDECEA] p-4 text-sm text-[#B42318]">
              <b>No rider has accepted for {job.waiting_minutes} minutes.</b> Assign someone below, or open the order to cancel it and refund the customer's wallet.
            </div>
          )}
          {job.problem && <div className="rounded-2xl bg-[#FFF6EE] p-4 text-sm text-[#B4470C]"><b>Rider reported:</b> {job.problem}</div>}
          <div className={`${ACARD} h-72 overflow-hidden`}>
            {points.length ? <PointsMapLazy points={points} /> : <p className="flex h-full items-center justify-center p-4 text-center text-sm text-[#5B6675]">No map points yet. Addresses get map positions when GOOGLE_MAPS_API_KEY is set on the server.</p>}
          </div>
        </div>

        <div className="space-y-4">
          {canAssign && (
            <div className={`${ACARD} p-5`}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold">Choose a rider</h2>
                <span className="text-xs text-[#5B6675]">Online first, then closest · max {max} orders per trip</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-sm">
                  <thead><tr className="text-left text-xs text-[#5B6675]"><th className="py-2 pl-10">Rider</th><th>Distance</th><th>Status</th><th>Trip load</th><th>Rating</th><th>Acceptance</th></tr></thead>
                  <tbody>
                    {riders.map((r) => {
                      const full = (r.active_jobs || 0) >= max
                      const current = job.rider?.id === r.id
                      return (
                        <tr key={r.id} onClick={() => !full && !current && setPick(r.id)} className={`cursor-pointer border-t border-[#F3F4F7] ${pick === r.id ? 'bg-[#EEF0FF]' : ''} ${full || current ? 'cursor-default opacity-50' : 'hover:bg-[#F8F9FC]'}`}>
                          <td className="py-3"><label className="flex items-center gap-3 font-semibold"><input type="radio" name="rider" disabled={full || current} checked={pick === r.id} onChange={() => setPick(r.id)} className="h-4 w-4 accent-[#3D47F2]" />{r.name}{current && <Chip tone="blue">Assigned</Chip>}</label><p className="pl-7 text-xs text-[#5B6675]">{VEHICLE[r.vehicle_type]}{r.zone ? ` · ${r.zone}` : ''}</p></td>
                          <td>{r.distance_km != null ? `${r.distance_km} km` : '–'}</td>
                          <td>{r.online ? (r.active_jobs ? 'On a trip' : 'Available') : <span className="text-[#5B6675]">Offline · {ago(r.location?.at)}</span>}</td>
                          <td className={full ? 'text-[#B42318]' : r.active_jobs ? 'text-[#1E7A43]' : ''}>{r.active_jobs || 0} of {max}{full ? ' · Full' : r.active_jobs ? '' : ' · Empty'}</td>
                          <td>{r.rating != null ? `${r.rating} ★` : 'New'}</td>
                          <td>{r.acceptance_rate != null ? `${r.acceptance_rate}%` : '–'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                {!riders.length && <p className="py-6 text-center text-sm text-[#5B6675]">No active riders yet. <Link href="/admin/riders" className="font-semibold text-[#3D47F2]">Add riders</Link></p>}
              </div>
              <label className="mt-4 block text-sm font-semibold">Note to rider (optional)
                <input className={`${AINPUT} mt-1`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Customer is at the back office, ask for Mr Bayo." />
              </label>
              <div className="mt-4 flex flex-wrap justify-end gap-2">
                <label className="mr-auto flex items-center gap-2 text-sm"><input type="checkbox" checked={job.urgent} disabled={!['WAITING', 'OFFERED'].includes(job.status) || busy === 'urgent'} onChange={(e) => run('urgent', () => adminRidersApi.offer(job.id, { urgent: e.target.checked }), e.target.checked ? 'Marked urgent (rider pay +bonus)' : 'No longer urgent')} className="h-4 w-4 accent-[#E5332A]" /> Urgent</label>
                {['WAITING', 'OFFERED'].includes(job.status) && <button type="button" className={ABTN_OUTLINE} disabled={busy === 'offer'} onClick={() => run('offer', async () => { const r = await adminRidersApi.offer(job.id, { reset: true }); if (!r.offered) throw new Error('No online rider within the offer radius') }, 'Offered to the closest rider again')}>Offer automatically</button>}
                <button type="button" className={ABTN} disabled={!chosen || busy === 'assign'} onClick={() => run('assign', () => adminRidersApi.assign(job.id, pick, note), `Assigned to ${chosen?.name}`)}>{chosen ? `Assign to ${chosen.name}` : 'Pick a rider'}</button>
              </div>
            </div>
          )}

          {job.status === 'AT_HUB' && (
            <div className={`${ACARD} flex flex-wrap items-center gap-3 p-5`}>
              <p className="flex-1 text-sm"><b>{job.rider?.name}</b> says the parcel is at the hub. Check it in, then confirm. The rider is paid {naira(job.rider_pay)}.</p>
              <button type="button" className={ABTN} disabled={busy === 'hub'} onClick={() => run('hub', () => adminRidersApi.handover(job.id), 'Hand-over confirmed')}>Confirm hand-over</button>
            </div>
          )}

          <div className={`${ACARD} p-5`}>
            <h2 className="mb-3 text-base font-bold">Timeline</h2>
            <ol className="space-y-3 text-sm">
              {([['Job created', job.created_at], ['Rider accepted', job.accepted_at], ['Arrived at pick-up', job.arrived_pickup_at], ['Picked up', job.picked_up_at], [job.kind === 'LOCAL' ? 'Arrived at receiver' : 'Arrived at hub', job.arrived_dropoff_at], [job.kind === 'LOCAL' ? 'Delivered' : 'Hand-over confirmed', job.delivered_at || job.completed_at]] as [string, string | null][]).map(([label, at]) => (
                <li key={label} className="flex gap-3"><span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${at ? 'bg-[#3D47F2]' : 'bg-[#DDE0EA]'}`} /><span className="flex-1">{label}</span><span className="text-[#5B6675]">{clock(at)}</span></li>
              ))}
            </ol>
            {job.rider && <p className="mt-4 text-sm">Rider: <Link href={`/admin/riders/${job.rider.id}`} className="font-semibold text-[#3D47F2]">{job.rider.name}</Link> · <a href={`tel:${job.rider.phone_number}`} className="text-[#3D47F2]">{job.rider.phone_number}</a>{job.rider.location && ` · last seen ${ago(job.rider.location.at)}`}</p>}
            {job.rating && <p className="mt-2 text-sm">Customer rating: <span className="text-[#F5A623]">{'★'.repeat(job.rating.stars)}</span><span className="text-[#DDE0EA]">{'★'.repeat(5 - job.rating.stars)}</span>{job.rating.tags.length ? ` · ${job.rating.tags.join(', ')}` : ''}{job.rating.comment ? ` · “${job.rating.comment}”` : ''}</p>}
            {job.received_by && <p className="mt-2 text-sm">Received by <b>{job.received_by}</b> · {job.code_matched ? 'delivery code matched' : 'no code (photo proof)'}</p>}
            {(job.pickup_photo_url || job.proof_photo_url || job.signature_url) && (
              <div className="mt-3 flex gap-3">
                {[['Pick-up', job.pickup_photo_url], ['Delivery', job.proof_photo_url], ['Signature', job.signature_url]].filter(([, u]) => u).map(([l, u]) => (
                  <a key={l} href={u as string} target="_blank" rel="noreferrer" className="text-center text-xs text-[#5B6675]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={u as string} alt={`${l} photo`} className="h-24 w-24 rounded-xl object-cover" />{l}
                  </a>
                ))}
              </div>
            )}
          </div>

          {job.offers.length > 0 && (
            <div className={`${ACARD} p-5`}>
              <h2 className="mb-3 text-base font-bold">Offers sent</h2>
              <table className="w-full text-sm">
                <tbody>
                  {job.offers.map((o, i) => (
                    <tr key={i} className="border-t border-[#F3F4F7]"><td className="py-2">{o.rider}</td><td>{o.distance_km != null ? `${o.distance_km} km` : '–'}</td><td><Chip tone={o.status === 'ACCEPTED' ? 'green' : o.status === 'PENDING' ? 'blue' : 'grey'}>{o.status.toLowerCase()}</Chip></td><td className="text-[#5B6675]">{o.decline_reason || ''}</td><td className="text-right text-[#5B6675]">{clock(o.created_at)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
