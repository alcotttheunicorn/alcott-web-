import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const alt = 'Alcott Logistics: door-to-door shipping worldwide'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// The share picture used when alcott.com.ng links are posted on WhatsApp,
// Facebook, X, LinkedIn and others.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#4043FF', padding: '64px 72px', color: 'white' }}>
        <div style={{ display: 'flex', alignItems: 'center', fontSize: 64, fontWeight: 800, letterSpacing: -2 }}>
          alcott
          <div style={{ width: 22, height: 22, borderRadius: 11, background: '#E5332A', marginLeft: 6, marginTop: -30 }} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>Door-to-door shipping worldwide</div>
          <div style={{ fontSize: 34, marginTop: 24, opacity: 0.9 }}>Express · Air freight · Sea freight · Road freight</div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 28, opacity: 0.9 }}>
          <span>www.alcott.com.ng</span>
          <span>+234 906 000 7571</span>
        </div>
      </div>
    ),
    size,
  )
}
