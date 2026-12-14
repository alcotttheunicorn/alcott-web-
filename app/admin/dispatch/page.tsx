'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Map, RefreshCw } from 'lucide-react'
import { ABTN, ABTN_OUTLINE, ACARD, AINPUT, AdminTitle, Notice, Segmented, Stat } from '@/components/admin/ui'
import { Chip, JobPill, ago, usePoll } from '@/components/admin/riders/shared'
import { naira } from '@/components/dashboard/ui'
import { apiErrorMessage } from '@/lib/api/dashboard-api'
import { adminRidersApi, type DispatchSettings, type QueueJob } from '@/lib/api/admin-riders-api'

type Tab = 'open' | 'moving' | 'hub' | 'done' | 'nojob'

const ref = (j: QueueJob) => j.shipment?.tracking_id || j.id.slice(0, 8).toUpperCase()

function StatusCell({ j }: { j: QueueJob }) {
  const left = j.offer ? Math.max(0, Math.round((new Date(j.offer.expires_at).getTime() - Date.now()) / 1000)) : null
  return (
    <div className="space-y-1">
      <JobPill status={j.status} />
      {j.status === 'OFFERED' && left != null && <p className="text-xs text-[#B4470C]">Offering · {left}s left</p>}
      {j.waiting_minutes != null && <p className={`text-xs ${j.waiting_minutes >= 30 ? 'font-bold text-[#B42318]' : 'text-[#5B6675]'}`}>Waiting {j.waiting_minutes} min{j.offers_tried ? ` · ${j.offers_tried} rider${j.offers_tried === 1 ? '' : 's'} passed` : ''}</p>}
      {j.problem && <p className="max-w-[220px] text-xs text-[#B42318]">⚠ {j.problem}</p>}
    </div>
  )
}

export default function DispatchPage() {
  const [tab, setTab] = useState<Tab>('open')
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState('')
  const { data, error, loading, reload } = usePoll(() => adminRidersApi.queue(), 10000)

  const act = async (key: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(key)
    setMsg(null)
    try {
      await fn()
      setMsg({ kind: 'ok', text: ok })
      await reload()
    } catch (e) {
      setMsg({ kind: 'error', text: apiErrorMessage(e) })
    } finally {
      setBusy('')
    }
  }

  const jobs = data?.jobs || []
  const rows = tab === 'open' ? jobs.filter((j) => ['WAITING', 'OFFERED', 'ACCEPTED', 'AT_PICKUP'].includes(j.status))
    : tab === 'moving' ? jobs.filter((j) => ['PICKED_UP', 'AT_DROPOFF', 'RETURNING'].includes(j.status))
    : tab === 'hub' ? jobs.filter((j) => j.status === 'AT_HUB')
    : tab === 'done' ? data?.done_today || [] : []
  const c = data?.counts

  return (
    <div className="p-4 lg:p-8">
      <AdminTitle
        title="Dispatch queue"
        subtitle="Paid orders get a rider job automatically. Each request goes to the closest online rider first, then the next."
        actions={<>
          <button type="button" className={ABTN_OUTLINE} onClick={() => reload()}><RefreshCw size={16} /> Refresh</button>
          <Link href="/admin/live-map" className={ABTN_OUTLINE}><Map size={16} /> Live map</Link>
        </>}
      />
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {error ? <Notice kind="error">{apiErrorMessage(error)}</Notice> : null}
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="No rider yet" value={c?.waiting ?? '–'} tone={c?.waiting ? 'orange' : undefined} />
        <Stat label="Over 30 min" value={c?.overdue ?? '–'} tone={c?.overdue ? 'red' : undefined} note="Waiting for a rider" />
        <Stat label="To pick-up" value={c?.to_pickup ?? '–'} />
        <Stat label="On the way" value={c?.on_the_way ?? '–'} />
        <Stat label="At hub" value={c?.at_hub ?? '–'} tone={c?.at_hub ? 'orange' : undefined} note="Confirm hand-over" />
        <Stat label="Done (24h)" value={c?.done_today ?? '–'} tone="green" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className={`${ACARD} min-w-0 p-4`}>
          <div className="mb-4">
            <Segmented value={tab} onChange={setTab} options={[
              ['open', `Waiting & to pick-up${c ? ` · ${c.waiting + c.to_pickup}` : ''}`],
              ['moving', `On the way${c ? ` · ${c.on_the_way}` : ''}`],
              ['hub', `At hub${c ? ` · ${c.at_hub}` : ''}`],
              ['done', 'Done (24h)'],
              ['nojob', `Paid, no job${data ? ` · ${data.paid_without_job.length}` : ''}`],
            ]} />
          </div>

          {tab === 'nojob' ? (
            <div>
              <p className="mb-3 text-sm text-[#5B6675]">Paid orders from before riders were switched on, or ones whose job was never created. Create a job to send them to riders.</p>
              <table className="w-full text-sm">
                <thead><tr className="border-b border-[#EEF0F5] text-left text-xs text-[#5B6675]"><th className="py-2">Order</th><th>Route</th><th>Paid</th><th /></tr></thead>
                <tbody>
                  {data?.paid_without_job.map((s) => (
                    <tr key={s.id} className="border-b border-[#F3F4F7]">
                      <td className="py-3 font-bold"><Link href={`/admin/orders/${s.id}`} className="hover:text-[#3D47F2]">{s.tracking_id || s.id.slice(0, 8)}</Link></td>
                      <td>{s.sender_city} → {s.receiver_city}</td>
                      <td className="text-[#5B6675]">{ago(s.created_at)}</td>
                      <td className="text-right"><button type="button" className={ABTN_OUTLINE} disabled={busy === s.id} onClick={() => act(s.id, () => adminRidersApi.createJob(s.id), 'Rider job created')}>Create rider job</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {data && !data.paid_without_job.length && <p className="py-8 text-center text-sm text-[#5B6675]">Every paid order has a rider job.</p>}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead><tr className="border-b border-[#EEF0F5] text-left text-xs text-[#5B6675]"><th className="py-2 pr-3">Order</th><th className="pr-3">Pick-up → destination</th><th className="pr-3">Status</th><th className="pr-3">Rider</th><th className="pr-3">Pay</th><th /></tr></thead>
                <tbody>
                  {rows.map((j) => (
                    <tr key={j.id} className="border-b border-[#F3F4F7] align-top">
                      <td className="py-3 pr-3">
                        <Link href={`/admin/dispatch/${j.id}`} className="font-bold hover:text-[#3D47F2]">{ref(j)}</Link>
                        <div className="mt-1 flex flex-wrap gap-1">
                          <Chip tone={j.kind === 'LOCAL' ? 'blue' : 'orange'}>{j.kind === 'LOCAL' ? 'Within Lagos' : 'To hub'}</Chip>
                          {j.urgent && <Chip tone="red">Urgent</Chip>}
                        </div>
                      </td>
                      <td className="max-w-[240px] py-3 pr-3">
                        <p className="font-semibold">{j.shipment?.sender_city}</p>
                        <p className="text-xs text-[#5B6675]">→ {j.kind === 'LOCAL' ? `${j.shipment?.receiver_city} (customer)` : `Alcott hub → ${j.shipment?.receiver_city}`}</p>
                        {j.shipment?.pickup_window && <p className="text-xs text-[#5B6675]">Window {j.shipment.pickup_window}</p>}
                      </td>
                      <td className="py-3 pr-3"><StatusCell j={j} /></td>
                      <td className="py-3 pr-3 text-xs">
                        {j.rider ? (
                          <div><p className="text-sm font-semibold">{j.rider.name}</p><p className="text-[#5B6675]">{j.rider.phone_number}</p>{j.rider.location && <p className="text-[#5B6675]">Seen {ago(j.rider.location.at)}</p>}</div>
                        ) : j.closest_riders?.length ? (
                          <ol className="space-y-0.5">
                            {j.closest_riders.map((r, i) => (
                              <li key={r.rider_id} className={j.offer?.rider_id === r.rider_id ? 'font-bold text-[#14202E]' : 'text-[#5B6675]'}>
                                {i + 1}. {r.name}{r.distance_km != null ? ` · ${r.distance_km} km` : ''}{r.active_jobs ? ` · ${r.active_jobs} on trip` : ''}{j.offer?.rider_id === r.rider_id ? ' · offered' : ''}
                              </li>
                            ))}
                          </ol>
                        ) : <p className="text-[#B42318]">No rider online</p>}
                      </td>
                      <td className="py-3 pr-3 text-xs"><p className="text-sm font-semibold">{naira(j.rider_pay)}</p><p className="text-[#5B6675]">of {naira(j.fare)}</p></td>
                      <td className="py-3 text-right">
                        <div className="flex flex-col items-end gap-1.5">
                          {j.status === 'AT_HUB' ? (
                            <button type="button" className={ABTN} disabled={busy === j.id} onClick={() => act(j.id, () => adminRidersApi.handover(j.id), `Hand-over confirmed for ${ref(j)}`)}>Confirm</button>
                          ) : ['WAITING', 'OFFERED', 'ACCEPTED', 'AT_PICKUP'].includes(j.status) ? (
                            <Link href={`/admin/dispatch/${j.id}`} className={j.status === 'WAITING' ? ABTN : ABTN_OUTLINE}>{j.rider ? 'Reassign' : 'Assign'}</Link>
                          ) : (
                            <Link href={`/admin/dispatch/${j.id}`} className={ABTN_OUTLINE}>Track</Link>
                          )}
                          {j.status === 'WAITING' && <button type="button" className="text-xs font-semibold text-[#3D47F2]" disabled={busy === `o${j.id}`} onClick={() => act(`o${j.id}`, async () => { const r = await adminRidersApi.offer(j.id, { reset: true }); if (!r.offered) throw new Error('No online rider in range') }, 'Offered again')}>Offer again</button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!loading && !rows.length && <p className="py-10 text-center text-sm text-[#5B6675]">Nothing here right now.</p>}
              {loading && !data && <p className="py-10 text-center text-sm text-[#5B6675]">Loading…</p>}
            </div>
          )}
        </div>
        {data && <RulesPanel initial={data.settings} onSaved={reload} />}
      </div>
    </div>
  )
}

function RulesPanel({ initial, onSaved }: { initial: DispatchSettings; onSaved: () => void }) {
  const [s, setS] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  useEffect(() => setS(initial), [initial.offer_seconds, initial.offer_radius_km, initial.max_active_jobs, initial.local_rider_share, initial.hub_dropoff_pay, initial.urgent_bonus, initial.hub_address]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    setBusy(true)
    setMsg(null)
    try {
      await adminRidersApi.saveSettings({ offer_radius_km: s.offer_radius_km, offer_seconds: s.offer_seconds, max_active_jobs: s.max_active_jobs, local_rider_share: s.local_rider_share, hub_dropoff_pay: s.hub_dropoff_pay, urgent_bonus: s.urgent_bonus, hub_name: s.hub_name, hub_address: s.hub_address })
      setMsg({ kind: 'ok', text: 'Rules saved. New jobs use them.' })
      onSaved()
    } catch (e) {
      setMsg({ kind: 'error', text: apiErrorMessage(e) })
    } finally {
      setBusy(false)
    }
  }
  const sel = (label: string, value: number, set: (v: number) => void, options: [number, string][]) => (
    <label className="block text-sm font-semibold text-[#14202E]">{label}
      <select className={`${AINPUT} mt-1`} value={value} onChange={(e) => set(Number(e.target.value))}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        {!options.some(([v]) => v === value) && <option value={value}>{value}</option>}
      </select>
    </label>
  )
  return (
    <div className={`${ACARD} h-fit space-y-4 p-5`}>
      <h2 className="text-lg font-bold">Dispatch rules</h2>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {sel('Offer radius', s.offer_radius_km, (v) => setS({ ...s, offer_radius_km: v }), [[3, '3 km'], [5, '5 km'], [8, '8 km'], [12, '12 km'], [20, '20 km']])}
      {sel('Time to accept', s.offer_seconds, (v) => setS({ ...s, offer_seconds: v }), [[20, '20 seconds'], [30, '30 seconds'], [45, '45 seconds'], [60, '60 seconds']])}
      {sel('Orders per trip', s.max_active_jobs, (v) => setS({ ...s, max_active_jobs: v }), [[1, '1 at a time'], [2, 'Up to 2'], [3, 'Up to 3'], [5, 'Up to 5']])}
      <p className="text-xs text-[#5B6675]">Offer order: closest online rider, then the next closest. Riders who decline or don't answer aren't asked again for that order.</p>
      <div className="border-t border-[#EEF0F5] pt-4">
        <h3 className="mb-3 font-bold">Rider pay</h3>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-semibold">Within Lagos: rider gets (%)
            <input className={`${AINPUT} mt-1`} type="number" min={50} max={100} value={Math.round(s.local_rider_share * 100)} onChange={(e) => setS({ ...s, local_rider_share: Number(e.target.value) / 100 })} />
          </label>
          <label className="text-sm font-semibold">Per hub drop-off (₦)
            <input className={`${AINPUT} mt-1`} type="number" min={0} step={50} value={s.hub_dropoff_pay} onChange={(e) => setS({ ...s, hub_dropoff_pay: Number(e.target.value) })} />
          </label>
          <label className="text-sm font-semibold">Urgent bonus (%)
            <input className={`${AINPUT} mt-1`} type="number" min={0} max={100} value={Math.round(s.urgent_bonus * 100)} onChange={(e) => setS({ ...s, urgent_bonus: Number(e.target.value) / 100 })} />
          </label>
        </div>
        <p className="mt-2 text-xs text-[#5B6675]">Within Lagos: Alcott keeps {100 - Math.round(s.local_rider_share * 100)}%. Interstate and international: the rider drops at the hub. Pay is fixed when the job is created.</p>
      </div>
      <div className="border-t border-[#EEF0F5] pt-4">
        <label className="block text-sm font-semibold">Drop-off hub
          <input className={`${AINPUT} mt-1`} value={s.hub_name} onChange={(e) => setS({ ...s, hub_name: e.target.value })} />
        </label>
        <textarea className={`${AINPUT} mt-2 h-16 py-2`} value={s.hub_address} onChange={(e) => setS({ ...s, hub_address: e.target.value })} />
      </div>
      <button type="button" className={`${ABTN} w-full`} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save rules'}</button>
    </div>
  )
}
