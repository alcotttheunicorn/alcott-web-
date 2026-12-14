/**
 * Rider app without network: job details are kept on the phone, and steps
 * (with their photos) are saved and sent in order when the network is back,
 * carrying the time the rider actually did them.
 */
import { riderApi, riderError, type JobStatus, type RiderJob } from './api'

type Fields = Record<string, string | Blob | null | undefined>
export interface QueuedStep { id?: number; jobId: string; action: string; fields: Fields; client_time: string; ref: string }

const DB = 'alcott-rider'
const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('queue')) db.createObjectStore('queue', { keyPath: 'id', autoIncrement: true })
      if (!db.objectStoreNames.contains('jobs')) db.createObjectStore('jobs', { keyPath: 'id' })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })

const tx = async <T,>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) => {
  const db = await open()
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(store, mode)
    const req = fn(t.objectStore(store))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

const changed = () => window.dispatchEvent(new Event('rider:queue'))

export const isNetworkError = (e: unknown) => {
  const err = e as { response?: unknown; code?: string; message?: string }
  return !err?.response && (err?.code === 'ERR_NETWORK' || err?.code === 'ECONNABORTED' || err?.message === 'Network Error' || (typeof navigator !== 'undefined' && !navigator.onLine))
}

// ---------- Job cache ----------

export const cacheJob = (job: RiderJob) => tx('jobs', 'readwrite', (s) => s.put(job)).catch(() => undefined)
export const cachedJob = (id: string) => tx<RiderJob | undefined>('jobs', 'readonly', (s) => s.get(id)).catch(() => undefined)

// ---------- Queue ----------

export const queued = () => tx<QueuedStep[]>('queue', 'readonly', (s) => s.getAll()).catch(() => [] as QueuedStep[])

export async function queueStep(job: RiderJob, action: string, fields: Fields) {
  const item: QueuedStep = { jobId: job.id, action, fields, client_time: new Date().toISOString(), ref: job.shipment?.tracking_id || job.id.slice(0, 8) }
  await tx('queue', 'readwrite', (s) => s.add(item))
  changed()
}

const NEXT: Record<string, JobStatus> = { arrive_pickup: 'AT_PICKUP', pick_up: 'PICKED_UP', arrive_dropoff: 'AT_DROPOFF', deliver: 'DELIVERED', at_hub: 'AT_HUB', return_to_hub: 'RETURNING' }

/** What the job looks like on this phone once a saved step is counted. */
export function applyLocally(job: RiderJob, action: string, fields: Fields, at = new Date().toISOString()): RiderJob {
  const next = { ...job, status: NEXT[action] || job.status }
  if (action === 'arrive_pickup') next.arrived_pickup_at = at
  if (action === 'pick_up') { next.picked_up_at = at; next.arrived_pickup_at ||= at }
  if (action === 'arrive_dropoff') next.arrived_dropoff_at = at
  if (action === 'deliver') { next.delivered_at = at; next.completed_at = at; next.received_by = (fields.received_by as string) || null }
  if (action === 'at_hub') next.arrived_dropoff_at = at
  if (action === 'return_to_hub') next.problem = (fields.reason as string) || null
  return next
}

/** A job with any of its still-unsent steps counted. */
export async function withPending(job: RiderJob) {
  const items = (await queued()).filter((q) => q.jobId === job.id)
  return items.reduce((j, q) => applyLocally(j, q.action, q.fields, q.client_time), job)
}

let flushing = false

/**
 * Sends saved steps in order. Stops at the first network failure (tries again later).
 * A step the server refuses (wrong code, already done) is dropped and reported.
 */
export async function flushQueue(): Promise<{ sent: number; failed: { ref: string; action: string; message: string }[] }> {
  const result = { sent: 0, failed: [] as { ref: string; action: string; message: string }[] }
  if (flushing) return result
  flushing = true
  try {
    for (const item of await queued()) {
      try {
        const job = await riderApi.step(item.jobId, item.action, { ...item.fields, client_time: item.client_time })
        await cacheJob(job)
        result.sent++
      } catch (e) {
        if (isNetworkError(e)) break
        result.failed.push({ ref: item.ref, action: item.action, message: riderError(e) })
      }
      await tx('queue', 'readwrite', (s) => s.delete(item.id as number))
      changed()
    }
  } finally {
    flushing = false
  }
  return result
}
