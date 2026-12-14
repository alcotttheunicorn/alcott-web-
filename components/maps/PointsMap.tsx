'use client'

import L from 'leaflet'
import { MapContainer, TileLayer, Marker, Polyline, Tooltip, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useMemo } from 'react'

export interface MapPoint {
  id: string
  lat: number
  lng: number
  kind: 'me' | 'rider' | 'pickup' | 'dropoff' | 'hub' | 'idle' | 'offline'
  label?: string
  onClick?: () => void
}

const COLORS: Record<MapPoint['kind'], string> = {
  me: '#3D47F2', rider: '#E5332A', idle: '#3D47F2', offline: '#8A94A6', pickup: '#3D47F2', dropoff: '#E5332A', hub: '#14202E',
}

function icon(kind: MapPoint['kind'], label?: string) {
  const c = COLORS[kind]
  if (kind === 'me' || kind === 'rider' || kind === 'idle' || kind === 'offline') {
    return L.divIcon({
      className: '',
      html: `<div style="width:40px;height:40px;border-radius:9999px;background:${c}26;display:flex;align-items:center;justify-content:center">
        <div style="width:18px;height:18px;border-radius:9999px;background:${c};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.3)"></div></div>`,
      iconSize: [40, 40],
      iconAnchor: [20, 20],
    })
  }
  const text = label ? `<div style="position:absolute;bottom:34px;left:50%;transform:translateX(-50%);white-space:nowrap;background:${c};color:#fff;font:700 11px/1 system-ui;padding:4px 7px;border-radius:999px">${label.replace(/[<>&]/g, '')}</div>` : ''
  return L.divIcon({
    className: '',
    html: `<div style="position:relative;width:28px;height:34px">${text}
      <svg width="28" height="34" viewBox="0 0 28 34"><path d="M14 33s12-11.3 12-19A12 12 0 0 0 2 14c0 7.7 12 19 12 19z" fill="${c}" stroke="#fff" stroke-width="2"/><circle cx="14" cy="14" r="4.5" fill="#fff"/></svg></div>`,
    iconSize: [28, 34],
    iconAnchor: [14, 33],
  })
}

function Fit({ points, follow }: { points: MapPoint[]; follow?: string }) {
  const map = useMap()
  const key = follow ? points.find((p) => p.id === follow) : null
  const sig = points.map((p) => p.id).join('|')
  useEffect(() => {
    if (!points.length) return
    if (points.length === 1) map.setView([points[0].lat, points[0].lng], 15)
    else map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number])).pad(0.25))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig])
  useEffect(() => {
    if (key) map.panTo([key.lat, key.lng], { animate: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key?.lat, key?.lng])
  return null
}

export default function PointsMap({ points, route, follow, className, solidRoute }: { points: MapPoint[]; route?: [number, number][] | null; follow?: string; className?: string; solidRoute?: boolean }) {
  const center = useMemo<[number, number]>(() => (points[0] ? [points[0].lat, points[0].lng] : [6.5095, 3.3711]), [points])
  return (
    <MapContainer center={center} zoom={13} zoomControl={false} attributionControl className={className || 'h-full w-full z-0'}>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {route && route.length > 1 && <Polyline positions={route} pathOptions={solidRoute ? { color: '#3D47F2', weight: 4, opacity: 0.9, lineCap: 'round', lineJoin: 'round' } : { color: '#3D47F2', weight: 5, opacity: 0.85, dashArray: '1 10', lineCap: 'round' }} />}
      {points.map((p) => (
        <Marker key={p.id} position={[p.lat, p.lng]} icon={icon(p.kind, p.kind === 'pickup' || p.kind === 'dropoff' || p.kind === 'hub' ? p.label : undefined)} eventHandlers={p.onClick ? { click: p.onClick } : undefined}>
          {p.label && (p.kind === 'rider' || p.kind === 'idle' || p.kind === 'offline') ? <Tooltip direction="top" offset={[0, -14]}>{p.label}</Tooltip> : null}
        </Marker>
      ))}
      <Fit points={points} follow={follow} />
    </MapContainer>
  )
}
