import type { TeamColors } from '@/helpers/wrapped'
import type { TowerRow } from '@/helpers/wrapped/story'
import { BOARD, CHALK, MUTED, SCREEN, SELF_ROW } from '../tokens'
import styles from '@/styles/Wrapped.module.css'

// TowerRow rows fit as-is. The looser fields let a card reuse the tower for
// other lists (e.g. a retired row: pos "R7", no points, gap "RETIRED").
export interface TimingTowerRow extends Omit<TowerRow, 'pos' | 'points'> {
  pos: number | string
  points?: number | string
  gapColor?: string
}

interface Props {
  rows: (TowerRow | TimingTowerRow)[]
  colors?: Pick<TeamColors, 'secondary'>
  label?: string
  // Width of the right-hand gap column, for longer text such as round lists.
  gapWidth?: number
}

export default function TimingTower({
  rows,
  colors,
  label = 'Timing tower',
  gapWidth = 96,
}: Props) {
  const showPoints = rows.some((r) => r.points !== undefined)
  const columns = showPoints
    ? '34px 5px minmax(0, 1fr) 56px 76px'
    : `44px 5px minmax(0, 1fr) ${gapWidth}px`
  return (
    <ul
      aria-label={label}
      className={styles.tower}
      style={{ background: SCREEN }}
    >
      {rows.map((r, i) => {
        const gapColor =
          ('gapColor' in r && r.gapColor) ||
          (r.isSelf ? colors?.secondary ?? CHALK : MUTED)
        return (
          <li
            key={`${r.pos}-${r.code}-${i}`}
            className={styles.towerRow}
            style={{
              gridTemplateColumns: columns,
              background: r.isSelf ? SELF_ROW : BOARD,
            }}
          >
            <span className={styles.towerPos}>{r.pos}</span>
            <span style={{ height: 22, background: r.color }} />
            <span className={styles.towerCode}>{r.code}</span>
            {showPoints && (
              <span className={styles.towerNum}>{r.points ?? ''}</span>
            )}
            <span className={styles.towerNum} style={{ color: gapColor }}>
              {r.gap}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
