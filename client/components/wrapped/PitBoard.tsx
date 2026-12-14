import type { TeamColors } from '@/helpers/wrapped'
import styles from '@/styles/Wrapped.module.css'
import { BOARD, CHALK, FONT_BOARD, SLOT } from './tokens'

export type PitBoardSize = 'xl' | 'lg' | 'md'

export interface PitBoardRow {
  text: string
  size: PitBoardSize
  tone?: 'chalk' | 'accent'
}

interface Props {
  rows: PitBoardRow[]
  // Used for rows with tone 'accent'; pass the team's secondary colour.
  colors?: Pick<TeamColors, 'secondary'>
  // Plays the settle-in animation (off under prefers-reduced-motion).
  animate?: boolean
}

const SIZES: Record<PitBoardSize, { fontSize: number; lineHeight: number }> = {
  xl: { fontSize: 200, lineHeight: 0.9 },
  lg: { fontSize: 72, lineHeight: 1 },
  md: { fontSize: 44, lineHeight: 1 },
}

export default function PitBoard({ rows, colors, animate = true }: Props) {
  const accent = colors?.secondary ?? CHALK
  return (
    <div
      className={
        animate ? `${styles.board} ${styles.boardSettle}` : styles.board
      }
      style={{ background: BOARD }}
    >
      {rows.map((row, i) => (
        <div
          key={`${i}-${row.text}`}
          className={styles.boardSlot}
          style={{
            background: SLOT,
            color: row.tone === 'accent' ? accent : CHALK,
            fontFamily: FONT_BOARD,
            ...SIZES[row.size],
          }}
        >
          {row.text}
        </div>
      ))}
    </div>
  )
}
