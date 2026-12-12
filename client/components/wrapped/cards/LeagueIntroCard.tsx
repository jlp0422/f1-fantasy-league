import LiveryCar from '../art/LiveryCar'
import { BOARD, CHALK, FONT_BOARD, FONT_BODY, MUTED, TARMAC } from '../tokens'
import { Board, Slot, fmt, TOP_INSET } from './shared'
import type { LeagueCardProps } from './shared'

// A 2-wide starting grid, one car per team in P1..Pn order. Odd cars sit a
// little further back, like a staggered grid.
export default function LeagueIntroCard({ data }: LeagueCardProps) {
  const copy = data.league.copy['league-intro']
  return (
    <div
      style={{
        height: '100%',
        overflow: 'hidden',
        background: TARMAC,
        color: CHALK,
        fontFamily: FONT_BODY,
        display: 'flex',
        flexDirection: 'column',
        paddingTop: TOP_INSET,
        boxSizing: 'border-box',
      }}
    >
      <p style={{ margin: '22px 24px 0', fontSize: 20, fontWeight: 600 }}>
        The whole league
      </p>
      <h1
        style={{
          margin: '4px 24px 0',
          fontFamily: FONT_BOARD,
          fontWeight: 900,
          fontSize: 52,
          lineHeight: 0.9,
          textTransform: 'uppercase',
        }}
      >
        {data.season} on the grid
      </h1>

      <ol
        style={{
          listStyle: 'none',
          padding: 0,
          margin: '18px 14px 0',
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          columnGap: 10,
          rowGap: 4,
        }}
      >
        {data.teams.map((t, i) => (
          <li
            key={t.team.id}
            style={{
              paddingTop: i % 2 ? 18 : 0,
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 8,
                minWidth: 0,
              }}
            >
              <span
                style={{
                  fontFamily: FONT_BOARD,
                  fontWeight: 700,
                  fontSize: 17,
                  color: MUTED,
                  borderTop: `3px solid ${CHALK}`,
                  paddingTop: 2,
                  paddingRight: 10,
                }}
              >
                P{t.position}
              </span>
              <span
                style={{
                  minWidth: 0,
                  fontSize: 14,
                  color: MUTED,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {t.team.name}
              </span>
            </div>
            <LiveryCar colors={t.colors} label={`${t.team.name} car`} />
          </li>
        ))}
      </ol>

      <Board
        margin='auto 20px 34px'
        animate={false}
        flat
        style={{ background: BOARD }}
      >
        <Slot size={48} padding='6px 14px 2px'>
          {fmt(data.league.totalPoints)} pts
        </Slot>
        {copy && (
          <Slot
            size={18}
            weight={700}
            padding='6px 14px 4px'
            lineHeight={1.3}
            style={{
              fontFamily: FONT_BODY,
              fontWeight: 400,
              textTransform: 'none',
              whiteSpace: 'normal',
            }}
          >
            {copy}
          </Slot>
        )}
      </Board>
    </div>
  )
}
