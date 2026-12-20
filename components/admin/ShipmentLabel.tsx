import { code128Bars } from '@/lib/code128'
import type { ShipmentData } from '@/lib/api/types'

/** A Code 128 barcode of the tracking number (the Alcott AWB). */
export function Barcode({ value, height = 80, maxWidthIn = 3.6 }: { value: string; height?: number; maxWidthIn?: number }) {
  const { bars, width } = code128Bars(value)
  // Whole units per bar module keep the edges sharp, so scanners read it.
  const module = Math.max(1, Math.floor((maxWidthIn * 96) / width))
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" width={width * module} height={height} style={{ display: 'block', margin: '0 auto' }} role="img" aria-label={`Barcode ${value}`} shapeRendering="crispEdges">
      <rect width={width} height={height} fill="#fff" />
      {bars.map(([x, w]) => <rect key={x} x={x} width={w} height={height} fill="#000" />)}
    </svg>
  )
}

const city = (s?: string | null) => (s || '').split(',')[0].trim()
const line = (...parts: (string | null | undefined)[]) => parts.map((p) => (p || '').trim()).filter(Boolean).join(', ')

/** Where the parcel is going, in big letters: the city, or the country when it leaves Nigeria. */
const destinationCode = (s: ShipmentData) => {
  const parts = String(s.receiver_city || s.receiver_address || '').split(',').map((p) => p.trim()).filter(Boolean)
  const country = parts.length > 1 ? parts[parts.length - 1] : ''
  const abroad = country && !/nigeria/i.test(country)
  return (abroad ? country : parts[0] || 'LAGOS').toUpperCase().slice(0, 18)
}

/**
 * 4 × 6 inch parcel label. Sized in inches so it prints true on a label printer
 * or as one page on A4/Letter when the printer is set to 4×6.
 */
export function ShipmentLabel({ shipment: s, piece = 1, pieces = 1 }: { shipment: ShipmentData; piece?: number; pieces?: number }) {
  const awb = s.tracking_id
  const booked = s.created_at ? new Date(s.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
  const dims = s.package_length && s.package_width && s.package_height ? `${s.package_length}×${s.package_width}×${s.package_height} cm` : null
  return (
    <div className="shipment-label" style={{ width: '4in', height: '6in', boxSizing: 'border-box', padding: '0.14in', background: '#fff', color: '#000', fontFamily: 'Arial, Helvetica, sans-serif', display: 'flex', flexDirection: 'column', gap: '0.08in', border: '1px solid #000', pageBreakAfter: 'always', breakAfter: 'page' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '2px solid #000', paddingBottom: '0.06in' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/alcott-logo.png" alt="Alcott" style={{ height: '0.36in', width: 'auto' }} />
        <div style={{ textAlign: 'right', fontSize: '8pt', lineHeight: 1.25 }}>
          <div style={{ fontWeight: 700 }}>alcott.com.ng</div>
          <div>+234 906 000 7571</div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'stretch', gap: '0.08in' }}>
        <div style={{ flex: 1, border: '2px solid #000', padding: '0.04in 0.08in' }}>
          <div style={{ fontSize: '7pt', fontWeight: 700 }}>DESTINATION</div>
          <div style={{ fontSize: destinationCode(s).length > 9 ? '20pt' : '28pt', fontWeight: 800, lineHeight: 1.05, wordBreak: 'break-word' }}>{destinationCode(s)}</div>
        </div>
        <div style={{ width: '1.1in', background: '#000', color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0.04in' }}>
          <div style={{ fontSize: '7pt', fontWeight: 700 }}>PIECE</div>
          <div style={{ fontSize: '20pt', fontWeight: 800 }}>{piece}/{pieces}</div>
        </div>
      </div>

      <div style={{ border: '1px solid #000', padding: '0.06in 0.08in', fontSize: '9.5pt', lineHeight: 1.3 }}>
        <div style={{ fontSize: '7pt', fontWeight: 700 }}>TO</div>
        <div style={{ fontSize: '12pt', fontWeight: 700 }}>{s.receiver_name || '—'}</div>
        <div>{line(s.receiver_address_details, s.receiver_address) || s.receiver_city}</div>
        {s.receiver_zip_code ? <div>{s.receiver_zip_code}</div> : null}
        <div style={{ fontWeight: 700 }}>{s.receiver_phone_number}</div>
      </div>

      <div style={{ border: '1px solid #000', padding: '0.05in 0.08in', fontSize: '8pt', lineHeight: 1.3 }}>
        <div style={{ fontSize: '7pt', fontWeight: 700 }}>FROM</div>
        <div style={{ fontWeight: 700 }}>{s.sender_name || '—'}</div>
        <div>{line(city(s.sender_city) || s.sender_address)} · {s.sender_phone_number}</div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', border: '1px solid #000', fontSize: '8pt' }}>
        {[['Weight', s.package_weight != null ? `${s.package_weight} kg` : '—'], ['Contents', s.package_category || '—'], ['Booked', booked || '—']].map(([k, v], i) => (
          <div key={k} style={{ padding: '0.04in 0.06in', borderLeft: i ? '1px solid #000' : undefined }}>
            <div style={{ fontSize: '6.5pt', fontWeight: 700 }}>{k.toUpperCase()}</div>
            <div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v}</div>
          </div>
        ))}
      </div>
      {dims || s.insured ? <div style={{ fontSize: '7.5pt' }}>{[dims, s.insured ? 'Insured' : null].filter(Boolean).join(' · ')}</div> : null}

      <div style={{ marginTop: 'auto', textAlign: 'center' }}>
        <div style={{ fontSize: '7pt', fontWeight: 700, textAlign: 'left' }}>ALCOTT AWB</div>
        {awb ? <Barcode value={awb} height={86} /> : <div style={{ height: 86, border: '1px dashed #000' }} />}
        <div style={{ fontSize: '17pt', fontWeight: 800, letterSpacing: '0.08em' }}>{awb ? awb.replace(/^(\d{2})(\d{6})(\d{2})$/, '$1 $2 $3') : 'NO AWB YET'}</div>
      </div>
    </div>
  )
}
