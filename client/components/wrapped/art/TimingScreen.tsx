import type { ReactNode } from 'react'
import styles from '@/styles/Wrapped.module.css'
import Chequer from './Chequer'
import { BOARD, SCREEN, SCREEN_BORDER } from '../tokens'

interface Props {
  roundsCompleted: number
  totalRounds: number
  // Shows the chequered flag. Defaults to "every round is in".
  complete?: boolean
  children: ReactNode
}

const SECTORS = ['#A855F7', '#22C55E', '#EAB308']

export default function TimingScreen({
  roundsCompleted,
  totalRounds,
  complete = roundsCompleted >= totalRounds,
  children,
}: Props) {
  return (
    <div
      className={styles.screen}
      style={{
        background: SCREEN,
        border: `3px solid ${SCREEN_BORDER}`,
        borderRadius: 10,
      }}
    >
      <div className={styles.screenHeader}>
        <span>
          LAP {roundsCompleted}/{totalRounds}
        </span>
        <span aria-hidden='true' style={{ display: 'flex', gap: 4 }}>
          {SECTORS.map((c) => (
            <span key={c} style={{ width: 26, height: 8, background: c }} />
          ))}
        </span>
        <span aria-hidden='true' style={{ width: 22, minHeight: 14 }}>
          {complete && <Chequer size={14} style={{ width: 22 }} />}
        </span>
      </div>
      <div
        style={{ background: BOARD, borderRadius: 4, padding: '10px 4px 6px' }}
      >
        {children}
      </div>
    </div>
  )
}
