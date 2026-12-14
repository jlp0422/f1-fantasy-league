import type { ReactNode } from 'react'
import { getCircuitOutline } from '@/constants/circuits'
import type { CircuitOutline } from '@/constants/circuits'
import { FONT_BOARD } from '../tokens'

interface Props {
  location: string
  season: string
  // Text under the circuit, e.g. the race name. Defaults to the location.
  caption?: string
  // Overlay slot (top right), e.g. a yellow Flag. Shown with the outline or the fallback.
  children?: ReactNode
}

const WIDTH = 340
const HEIGHT = 196
// Room kept clear around the outline: the location caption sits below it.
const FIT = { left: 14, right: 14, top: 14, bottom: 34 }

// The chequered start/finish marker, centred on (x, y).
function StartChequer({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x - 5} ${y - 10})`}>
      {[0, 1, 2, 3].map((row) =>
        [0, 1].map((col) => (
          <rect
            key={`${row}-${col}`}
            x={col * 5}
            y={row * 5}
            width='5'
            height='5'
            fill={(row + col) % 2 === 0 ? 'currentColor' : 'none'}
            stroke='currentColor'
            strokeWidth='0.5'
          />
        ))
      )}
    </g>
  )
}

// A real circuit layout (FastF1 position data or bacinger/f1-circuits GeoJSON): the same stroke, centre
// line, chequer and yellow dot as the generic track, fitted to the 340x196
// footprint.
function OutlineCircuit({
  outline,
  location,
  children,
}: {
  outline: CircuitOutline
  location: string
  children?: ReactNode
}) {
  const [, , vw, vh] = outline.viewBox.split(' ').map(Number)
  const availW = WIDTH - FIT.left - FIT.right
  const availH = HEIGHT - FIT.top - FIT.bottom
  const scale = Math.min(availW / vw, availH / vh)
  const tx = FIT.left + (availW - vw * scale) / 2
  const ty = FIT.top + (availH - vh * scale) / 2
  const at = (x: number, y: number) => [tx + x * scale, ty + y * scale]
  const [startX, startY] = at(outline.start[0], outline.start[1])
  // The dot sits a fifth of the way round the lap.
  const nums = outline.path.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? []
  const count = Math.floor(nums.length / 2)
  const i = Math.min(count - 1, Math.floor(count / 5))
  const [dotX, dotY] = at(nums[i * 2] ?? 0, nums[i * 2 + 1] ?? 0)
  const stroke = {
    fill: 'none',
    stroke: 'currentColor',
    strokeLinejoin: 'round' as const,
    vectorEffect: 'non-scaling-stroke' as const,
  }
  return (
    <div style={{ position: 'relative', height: HEIGHT, width: '100%' }}>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        width='100%'
        height={HEIGHT}
        role='img'
        aria-label={`${location} circuit outline`}
        style={{ display: 'block' }}
      >
        <g transform={`translate(${tx} ${ty}) scale(${scale})`}>
          <path
            d={outline.path}
            {...stroke}
            strokeOpacity='0.3'
            strokeWidth='11'
          />
          <path
            d={outline.path}
            {...stroke}
            strokeWidth='1.5'
            strokeDasharray='5 6'
          />
        </g>
        <StartChequer x={startX} y={startY} />
        <circle
          cx={dotX}
          cy={dotY}
          r='7'
          fill='#FFD460'
          stroke='currentColor'
          strokeWidth='2.5'
        />
        <text
          x='4'
          y='188'
          fill='currentColor'
          fontWeight='700'
          fontSize='14'
          letterSpacing='1'
          style={{ fontFamily: FONT_BOARD, textTransform: 'uppercase' }}
        >
          {location}
        </text>
      </svg>
      {children && (
        <div style={{ position: 'absolute', right: 0, top: 0 }}>{children}</div>
      )}
    </div>
  )
}

// A deliberately generic closed track (not any real layout), used when no
// outline exists for the circuit: loop, start/finish chequer, yellow dot, and the
// race location as board text.
function FallbackCircuit({
  location,
  children,
}: {
  location: string
  children?: ReactNode
}) {
  const track =
    'M70 120 C40 100 50 50 100 45 L170 40 C200 38 205 70 225 75 ' +
    'C250 80 280 55 295 80 C310 105 285 140 250 145 L150 150 ' +
    'C120 152 110 175 80 165 C60 158 80 130 70 120 Z'
  return (
    <div style={{ position: 'relative', height: 196, width: '100%' }}>
      <svg
        viewBox='0 0 340 196'
        width='100%'
        height='196'
        role='img'
        aria-label={`Generic circuit illustration for ${location}`}
        style={{ display: 'block' }}
      >
        <path
          d={track}
          fill='none'
          stroke='currentColor'
          strokeOpacity='0.3'
          strokeWidth='11'
          strokeLinejoin='round'
        />
        <path
          d={track}
          fill='none'
          stroke='currentColor'
          strokeWidth='1.5'
          strokeDasharray='5 6'
          strokeLinejoin='round'
        />
        <g transform='translate(133 31)'>
          {[0, 1, 2, 3].map((row) =>
            [0, 1].map((col) => (
              <rect
                key={`${row}-${col}`}
                x={col * 5}
                y={row * 5}
                width='5'
                height='5'
                fill={(row + col) % 2 === 0 ? 'currentColor' : 'none'}
                stroke='currentColor'
                strokeWidth='0.5'
              />
            ))
          )}
        </g>
        <circle
          cx='225'
          cy='75'
          r='7'
          fill='#FFD460'
          stroke='currentColor'
          strokeWidth='2.5'
        />
        <text
          x='4'
          y='188'
          fill='currentColor'
          fontWeight='700'
          fontSize='14'
          letterSpacing='1'
          style={{ fontFamily: FONT_BOARD, textTransform: 'uppercase' }}
        >
          {location}
        </text>
      </svg>
      {children && (
        <div style={{ position: 'absolute', right: 0, top: 0 }}>{children}</div>
      )}
    </div>
  )
}

export default function CircuitArt({
  location,
  season,
  caption,
  children,
}: Props) {
  const outline = location ? getCircuitOutline(location, season) : null
  const label = caption?.trim() || location
  if (outline) {
    return (
      <OutlineCircuit outline={outline} location={label}>
        {children}
      </OutlineCircuit>
    )
  }
  return <FallbackCircuit location={label}>{children}</FallbackCircuit>
}
