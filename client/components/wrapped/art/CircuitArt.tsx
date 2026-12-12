import { useState } from 'react'
import type { ReactNode } from 'react'
import { getCloudinaryCircuitUrl } from '@/helpers/cars'
import Chequer from './Chequer'
import { BOARD } from '../tokens'

interface Props {
  location: string
  season: string
  // Overlay slot (top right), e.g. a yellow Flag. Hidden along with the image.
  children?: ReactNode
}

export default function CircuitArt({ location, season, children }: Props) {
  const src = getCloudinaryCircuitUrl(location, season, { format: 'png' })
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (failedSrc === src) return null

  return (
    <div style={{ position: 'relative', height: 196, width: '100%' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={`Circuit outline of ${location}`}
        onError={() => setFailedSrc(src)}
        // An error that fires before hydration never reaches onError.
        ref={(img) => {
          if (img && img.complete && img.naturalWidth === 0) setFailedSrc(src)
        }}
        style={{
          height: 196,
          width: '100%',
          objectFit: 'contain',
          mixBlendMode: 'multiply',
          filter: 'grayscale(1) contrast(1.4)',
        }}
      />
      <div
        aria-hidden='true'
        style={{
          position: 'absolute',
          left: 0,
          bottom: 4,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <Chequer
          size={16}
          style={{ width: 24, border: `1px solid ${BOARD}` }}
        />
        <span
          style={{
            width: 14,
            height: 14,
            borderRadius: '50%',
            background: '#FFD460',
            border: `3px solid ${BOARD}`,
            boxSizing: 'border-box',
          }}
        />
      </div>
      {children && (
        <div style={{ position: 'absolute', right: 0, top: 0 }}>{children}</div>
      )}
    </div>
  )
}
