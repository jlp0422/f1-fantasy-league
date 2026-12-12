import type { ReactNode } from 'react'
import type { AwardId, TeamColors } from '@/helpers/wrapped'
import { CHALK } from '../tokens'

interface Props {
  award: AwardId
  size?: number
  colors?: Pick<TeamColors, 'secondary'>
}

const LABELS: Record<AwardId, string> = {
  champion: 'Trophy',
  'grid-climber': 'Arrow climbing out of a grid slot',
  'big-weekend': 'Purple sector bar',
  'late-charger': 'Chequered flag',
  'draft-genius': 'Soft tyre',
  'mr-consistent': 'Metronome timing bars',
  'boom-or-bust': 'Spark',
  'wheeler-dealer': 'Pit board',
  'iron-man': 'Helmet',
  comeback: 'DRS flap',
  vibes: 'Radio speaker',
}

const stroke = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

const glyph = (award: AwardId, a: string): ReactNode => {
  switch (award) {
    case 'champion':
      return (
        <>
          <path d='M12 6h18v9c0 6-4 10-9 10s-9-4-9-10z' fill={a} />
          <path
            d='M12 9H5c0 7 3 10 7 10M30 9h7c0 7-3 10-7 10'
            {...stroke}
            stroke={CHALK}
            strokeWidth='3'
          />
          <path
            d='M21 25v7M14 36h14'
            {...stroke}
            stroke={CHALK}
            strokeWidth='4'
          />
        </>
      )
    case 'grid-climber':
      return (
        <>
          <path
            d='M6 36 V26 H36 V36'
            {...stroke}
            stroke={CHALK}
            strokeWidth='3'
          />
          <path
            d='M21 30 V6 M12 14 L21 5 L30 14'
            {...stroke}
            stroke={a}
            strokeWidth='4'
          />
        </>
      )
    case 'big-weekend':
      return (
        <>
          <rect x='4' y='12' width='34' height='6' fill='#A855F7' />
          <rect x='4' y='22' width='22' height='6' fill='#3A3F45' />
          <rect x='4' y='32' width='14' height='4' fill='#3A3F45' />
          <path d='M30 6l3 3-3 3' {...stroke} stroke={CHALK} strokeWidth='2' />
        </>
      )
    case 'late-charger':
      return (
        <>
          <path d='M9 4v36' {...stroke} stroke={CHALK} strokeWidth='3' />
          <rect x='12' y='6' width='24' height='18' fill={CHALK} />
          {[0, 1, 2, 3].flatMap((c) =>
            [0, 1, 2].map((r) =>
              (c + r) % 2 === 0 ? (
                <rect
                  key={`${c}${r}`}
                  x={12 + c * 6}
                  y={6 + r * 6}
                  width='6'
                  height='6'
                  fill='#1F2225'
                />
              ) : null
            )
          )}
        </>
      )
    case 'draft-genius':
      return (
        <>
          <circle cx='21' cy='21' r='18' fill='#111315' />
          <circle
            cx='21'
            cy='21'
            r='12'
            fill='none'
            stroke='#E10600'
            strokeWidth='3'
          />
          <circle cx='21' cy='21' r='6' fill='#3A3F45' />
        </>
      )
    case 'mr-consistent':
      return (
        <>
          {[6, 13, 20, 27, 34].map((x) => (
            <rect
              key={x}
              x={x}
              y='10'
              width='5'
              height='22'
              fill={x === 20 ? a : CHALK}
            />
          ))}
          <path d='M4 36h34' {...stroke} stroke={CHALK} strokeWidth='3' />
        </>
      )
    case 'boom-or-bust':
      return (
        <path
          d='M23 2 L10 24 H20 L17 40 L33 16 H23 Z'
          fill={a}
          stroke={CHALK}
          strokeWidth='2'
          strokeLinejoin='round'
        />
      )
    case 'wheeler-dealer':
      return (
        <>
          <rect x='6' y='5' width='30' height='20' rx='2' fill={CHALK} />
          <path
            d='M12 12h18M12 18h12'
            {...stroke}
            stroke='#1F2225'
            strokeWidth='3'
          />
          <path d='M21 25v13' {...stroke} stroke={a} strokeWidth='4' />
        </>
      )
    case 'iron-man':
      return (
        <>
          <path
            d='M5 28c0-12 7-20 17-20 8 0 14 6 14 14v8H5z'
            fill={a}
            stroke={CHALK}
            strokeWidth='2'
          />
          <path d='M20 16h16v8H20z' fill='#111315' />
          <path d='M5 34h31' {...stroke} stroke={CHALK} strokeWidth='3' />
        </>
      )
    case 'comeback':
      return (
        <>
          <path d='M4 34h34' {...stroke} stroke={CHALK} strokeWidth='3' />
          <path d='M8 34V20' {...stroke} stroke={CHALK} strokeWidth='3' />
          <path d='M8 22 L34 6' {...stroke} stroke={a} strokeWidth='5' />
          <path
            d='M8 22 L34 24'
            {...stroke}
            stroke={CHALK}
            strokeWidth='2'
            strokeDasharray='2 4'
          />
        </>
      )
    case 'vibes':
      return (
        <>
          <path d='M5 16h8l10-9v28l-10-9H5z' fill={CHALK} />
          <path
            d='M28 14c3 4 3 10 0 14M33 9c6 7 6 17 0 24'
            {...stroke}
            stroke={a}
            strokeWidth='3'
          />
        </>
      )
  }
}

export default function AwardIcon({ award, size = 42, colors }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 42 42'
      role='img'
      aria-label={`Award icon: ${LABELS[award]}`}
    >
      {glyph(award, colors?.secondary ?? CHALK)}
    </svg>
  )
}
