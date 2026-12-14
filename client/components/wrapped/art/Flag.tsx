import { CHALK, RED_FLAG, YELLOW_FLAG, BOARD } from '../tokens'

interface Props {
  kind: 'red' | 'yellow'
  width?: number
}

const LABELS = { red: 'Red flag', yellow: 'Yellow flag' } as const

export default function Flag({ kind, width = 92 }: Props) {
  return (
    <svg
      width={width}
      height={(width * 120) / 92}
      viewBox='0 0 92 120'
      role='img'
      aria-label={LABELS[kind]}
    >
      <line
        x1='10'
        y1='6'
        x2='10'
        y2='116'
        stroke={CHALK}
        strokeWidth='5'
        strokeLinecap='round'
      />
      <path
        d='M13 8 C34 0 52 20 86 10 L86 60 C52 70 34 50 13 58 Z'
        fill={kind === 'red' ? RED_FLAG : YELLOW_FLAG}
        stroke={BOARD}
        strokeWidth='3'
      />
    </svg>
  )
}
