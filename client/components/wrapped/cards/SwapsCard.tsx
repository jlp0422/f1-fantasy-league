import LiveryCar from '../art/LiveryCar'
import { BOARD, CHALK, FONT_BOARD, MUTED } from '../tokens'
import StatCard from './StatCard'
import { Board, Slot, TextPanel, accentOf, fitSize, fmt } from './shared'
import type { CardProps } from './shared'

// Rows beyond this are summarised so the card fits a phone screen.
const MAX_ROWS = 4

export default function SwapsCard({ team }: CardProps) {
  const { swaps, colors } = team
  const total = swaps.reduce((sum, s) => sum + s.pointsSince, 0)
  const summary = `${swaps.length} ${swaps.length === 1 ? 'swap' : 'swaps'}, ${
    total >= 0 ? '+' : ''
  }${fmt(total)} pts`
  const shown = swaps.slice(0, MAX_ROWS)
  const hidden = swaps.length - shown.length
  return (
    <StatCard
      team={team}
      variant={0}
      title='Your trips to the pit lane'
      fact={team.copy.swaps}
    >
      <div style={{ margin: '18px 20px 0', position: 'relative' }}>
        <Board margin='0'>
          <Slot
            size={94}
            lineHeight={0.95}
            padding='4px 14px 0'
            color={accentOf(colors)}
          >
            Box box
          </Slot>
          <Slot size={fitSize(summary, 40)} weight={700} padding='6px 14px 4px'>
            {summary}
          </Slot>
        </Board>
        <div
          aria-hidden='true'
          style={{
            position: 'absolute',
            left: 40,
            right: 40,
            bottom: -40,
            height: 36,
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ width: 6, background: BOARD }} />
          <span style={{ width: 6, background: BOARD }} />
        </div>
      </div>

      <div style={{ margin: '40px 0 0 46px', width: 290 }}>
        <LiveryCar colors={colors} />
      </div>
      <div
        aria-hidden='true'
        style={{
          margin: '0 20px',
          height: 6,
          background: `repeating-linear-gradient(90deg, ${CHALK} 0 14px, transparent 14px 28px)`,
        }}
      />
      <ul
        style={{
          listStyle: 'none',
          padding: 0,
          margin: '14px 20px 0',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        {shown.map((s, i) => (
          <li
            key={`${i}-${s.inDriverName}`}
            style={{
              background: BOARD,
              color: CHALK,
              borderRadius: 4,
              padding: '8px 12px',
              display: 'grid',
              gridTemplateColumns: '44px minmax(0, 1fr) 64px',
              gap: 10,
              alignItems: 'center',
            }}
          >
            <span
              style={{
                fontFamily: FONT_BOARD,
                fontWeight: 900,
                fontSize: 22,
                color: accentOf(colors),
              }}
            >
              {s.firstRound === null ? '–' : `R${s.firstRound}`}
            </span>
            <span style={{ fontSize: 17, lineHeight: 1.25, minWidth: 0 }}>
              <span style={{ color: MUTED }}>Out</span> {s.outDriverName}
              <br />
              <span style={{ color: MUTED }}>In</span> {s.inDriverName}
            </span>
            <span
              style={{
                fontFamily: FONT_BOARD,
                fontWeight: 900,
                fontSize: 26,
                textAlign: 'right',
              }}
            >
              {s.pointsSince >= 0 ? '+' : ''}
              {fmt(s.pointsSince)}
            </span>
          </li>
        ))}
        {hidden > 0 && (
          <li style={{ display: 'flex' }}>
            <TextPanel
              as='span'
              style={{ padding: '6px 12px', fontSize: 16, fontWeight: 600 }}
            >
              and {hidden} more {hidden === 1 ? 'swap' : 'swaps'}
            </TextPanel>
          </li>
        )}
      </ul>
    </StatCard>
  )
}
