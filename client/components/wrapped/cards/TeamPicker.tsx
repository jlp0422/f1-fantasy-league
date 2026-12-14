import { teamLabel } from '@/helpers/wrapped'
import type { WrappedData } from '@/helpers/wrapped'
import styles from '@/styles/Wrapped.module.css'
import Chequer from '../art/Chequer'
import LiveryCar from '../art/LiveryCar'
import { BOARD, CHALK, FONT_BOARD, FONT_BODY, MUTED, TARMAC } from '../tokens'

interface Props {
  data: WrappedData
  onSelect: (selection: number | 'league') => void
  // The viewer's own team, marked "Your team" in the list.
  yourTeamId?: number | null
}

const ROW = {
  border: 0,
  borderRadius: 4,
  background: BOARD,
  color: CHALK,
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  padding: '0 14px',
  fontFamily: FONT_BODY,
  textAlign: 'left',
  width: '100%',
} as const

export default function TeamPicker({ data, onSelect, yourTeamId }: Props) {
  return (
    <div
      style={{
        height: '100%',
        overflowY: 'auto',
        background: TARMAC,
        color: CHALK,
        fontFamily: FONT_BODY,
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
      }}
    >
      <Chequer size={22} />
      <h1
        style={{
          margin: '28px 24px 0',
          fontFamily: FONT_BOARD,
          fontWeight: 900,
          fontSize: 50,
          lineHeight: 0.92,
          textTransform: 'uppercase',
        }}
      >
        Whose season are we watching?
      </h1>
      <p
        style={{
          margin: '12px 24px 0',
          fontSize: 18,
          lineHeight: 1.35,
          color: MUTED,
        }}
      >
        Pick a team for its own story, or watch the whole league.
      </p>

      <div
        style={{
          margin: '22px 20px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <button
          type='button'
          className={styles.control}
          onClick={() => onSelect('league')}
          style={{
            ...ROW,
            minHeight: 56,
            border: `2px solid ${CHALK}`,
            fontSize: 20,
            fontWeight: 600,
          }}
        >
          <Chequer
            size={20}
            style={{ width: 30, height: 30, borderRadius: 3, flex: 'none' }}
          />
          Whole league
        </button>
        {data.teams.map((t) => (
          <button
            key={t.team.id}
            type='button'
            className={styles.control}
            onClick={() => onSelect(t.team.id)}
            style={{ ...ROW, minHeight: 48, fontSize: 19 }}
          >
            <span aria-hidden='true' style={{ width: 64, flex: 'none' }}>
              <LiveryCar colors={t.colors} label='' />
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>{teamLabel(t.team)}</span>
            {t.team.id === yourTeamId && (
              <span style={{ color: MUTED, fontSize: 16 }}>Your team</span>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}
