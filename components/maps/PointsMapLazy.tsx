'use client'

import dynamic from 'next/dynamic'
import type { MapPoint } from './PointsMap'

export type { MapPoint }

const PointsMap = dynamic(() => import('./PointsMap'), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-[#E4E5FF]" />,
})

export default function PointsMapLazy(props: { points: MapPoint[]; route?: [number, number][] | null; follow?: string; className?: string; solidRoute?: boolean }) {
  return <PointsMap {...props} />
}
