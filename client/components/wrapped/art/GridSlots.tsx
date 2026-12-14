import type { TeamColors } from '@/helpers/wrapped'
import { CHALK, FONT_BOARD, TARMAC } from '../tokens'

interface Props {
  from: number
  to: number
  colors?: Pick<TeamColors, 'secondary'>
}

const MIN_SLOTS = 18
// The svg viewBox is 350 wide; each slot box is 90 wide.
export const GRID_WIDTH = 350
export const GRID_SLOT_WIDTH = 90
// Vertical padding of the tarmac container around the svg.
export const GRID_PAD = 8

// Top-left of slot n in viewBox units.
export const gridSlot = (n: number) => {
  const left = n % 2 === 1
  const row = Math.floor((n - 1) / 2)
  const x = left ? 50 : 200
  const y = 14 + row * 30 + (left ? 0 : 15)
  return { x, y, left }
}

// viewBox height for a grid that must hold slots `from` and `to`.
export const gridHeight = (from: number, to: number): number => {
  const rawCount = Math.max(from, to, MIN_SLOTS)
  const count = rawCount % 2 === 0 ? rawCount : rawCount + 1
  return 14 + (count / 2) * 30 + 15 + 14
}

export default function GridSlots({ from, to, colors }: Props) {
  const accent = colors?.secondary ?? CHALK
  const rawCount = Math.max(from, to, MIN_SLOTS)
  const count = rawCount % 2 === 0 ? rawCount : rawCount + 1
  const height = gridHeight(from, to)
  const slot = gridSlot

  const a = slot(from)
  const b = slot(to)
  const sx = a.x + 45
  const sy = a.y + 10
  const ex = b.x + 45
  const ey = b.y + 10
  const c1 = { x: sx - 80, y: sy - 62 }
  const c2 = { x: ex + 50, y: ey + 86 }
  const angle = (Math.atan2(ey - c2.y, ex - c2.x) * 180) / Math.PI

  return (
    <div
      style={{
        background: TARMAC,
        borderRadius: 6,
        padding: `${GRID_PAD}px 0`,
      }}
    >
      <svg
        width='100%'
        viewBox={`0 0 350 ${height}`}
        role='img'
        aria-label={`Starting grid with an arrow from ${from} on the grid to ${to} at the finish`}
      >
        {Array.from({ length: count }, (_, k) => {
          const n = k + 1
          const { x, y } = slot(n)
          const hi = n === from || n === to
          const stroke = hi ? accent : '#8A9098'
          return (
            <g key={n}>
              <path
                d={`M${x} ${y + 18} V${y} H${x + 90} V${y + 18}`}
                fill='none'
                stroke={stroke}
                strokeWidth='3'
              />
              <text
                x={x - 26}
                y={y + 15}
                fill={stroke}
                fontSize='15'
                fontWeight='700'
                style={{ fontFamily: FONT_BOARD }}
              >
                P{n}
              </text>
            </g>
          )
        })}
        <path
          d={`M${sx} ${sy} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${ex} ${ey}`}
          fill='none'
          stroke={accent}
          strokeWidth='5'
          strokeLinecap='round'
          strokeDasharray='2 9'
        />
        <path
          d='M-10 -9 L2 0 L-10 9'
          fill='none'
          stroke={accent}
          strokeWidth='5'
          strokeLinecap='round'
          strokeLinejoin='round'
          transform={`translate(${ex} ${ey}) rotate(${angle})`}
        />
      </svg>
    </div>
  )
}
