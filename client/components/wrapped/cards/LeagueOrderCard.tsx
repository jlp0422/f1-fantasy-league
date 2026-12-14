import { teamLabel } from '@/helpers/wrapped'
import LiveryCar from '../art/LiveryCar'
import { teamCodes } from '@/helpers/wrapped/story'
import { BOARD, CHALK, FONT_BOARD, FONT_BODY, MUTED, SCREEN } from '../tokens'
import { COPY_SIZE, fmt, TOP_INSET } from './shared'
import type { LeagueCardProps } from './shared'
import Chequer from '../art/Chequer'

const SECTORS = ['#A855F7', '#22C55E', '#EAB308']

export default function LeagueOrderCard({ data }: LeagueCardProps) {
  const codes = teamCodes(data.teams.map((t) => t.team.name))
  const copy = data.league.copy['league-order']
  const title = data.isComplete
    ? 'Final classification'
    : 'Classification so far'
  return (
    <div
      style={{
        height: '100%',
        overflow: 'hidden',
        background: SCREEN,
        color: CHALK,
        fontFamily: FONT_BODY,
        display: 'flex',
        flexDirection: 'column',
        paddingTop: TOP_INSET,
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          margin: '22px 20px 0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontFamily: FONT_BOARD,
          fontWeight: 700,
          fontSize: 22,
        }}
      >
        <span>
          LAP {data.roundsCompleted}/{data.totalRounds}
        </span>
        <span aria-hidden='true' style={{ display: 'flex', gap: 4 }}>
          {SECTORS.map((c) => (
            <span key={c} style={{ width: 26, height: 8, background: c }} />
          ))}
        </span>
        <span aria-hidden='true' style={{ width: 30, height: 18 }}>
          {data.isComplete && (
            <Chequer size={18} invert style={{ width: 30 }} />
          )}
        </span>
      </div>
      <h1
        style={{
          margin: '12px 20px 0',
          fontFamily: FONT_BOARD,
          fontWeight: 900,
          fontSize: 52,
          lineHeight: 0.9,
          textTransform: 'uppercase',
        }}
      >
        {title}
      </h1>

      <ol
        aria-label='Standings'
        style={{
          listStyle: 'none',
          padding: 0,
          margin: '18px 16px 0',
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        {data.teams.map((t, i) => (
          <li
            key={t.team.id}
            style={{
              display: 'grid',
              gridTemplateColumns: '36px 56px minmax(0, 1fr) 50px 58px',
              alignItems: 'center',
              gap: 8,
              background: BOARD,
              borderRadius: 2,
              padding: '8px 10px 8px 6px',
            }}
          >
            <span
              style={{
                fontFamily: FONT_BOARD,
                fontWeight: 900,
                fontSize: 24,
                textAlign: 'center',
                background: CHALK,
                color: SCREEN,
                borderRadius: 2,
                lineHeight: 1.25,
              }}
            >
              {t.position}
            </span>
            <LiveryCar
              colors={t.colors}
              width={56}
              label={`${t.team.name} car`}
            />
            <span
              style={{
                display: 'flex',
                flexDirection: 'column',
                lineHeight: 1.1,
                minWidth: 0,
              }}
            >
              <span
                style={{
                  fontFamily: FONT_BOARD,
                  fontWeight: 700,
                  fontSize: 24,
                  letterSpacing: 1,
                }}
              >
                {codes[t.team.name]}
              </span>
              <span
                style={{
                  fontSize: 15,
                  color: MUTED,
                  overflowWrap: 'anywhere',
                }}
              >
                {teamLabel(t.team)}
              </span>
            </span>
            <span
              style={{
                fontFamily: FONT_BOARD,
                fontWeight: 700,
                fontSize: 22,
                textAlign: 'right',
              }}
            >
              {fmt(t.points)}
            </span>
            <span
              style={{
                fontFamily: FONT_BOARD,
                fontWeight: 700,
                fontSize: 20,
                textAlign: 'right',
                color: i === 0 ? MUTED : CHALK,
                textTransform: 'uppercase',
              }}
            >
              {i === 0
                ? 'Leader'
                : `+${fmt(data.teams[i - 1].points - t.points)}`}
            </span>
          </li>
        ))}
      </ol>

      {copy && (
        <p
          style={{
            margin: '16px 20px 0',
            fontSize: COPY_SIZE,
            lineHeight: 1.28,
          }}
        >
          {copy}
        </p>
      )}
    </div>
  )
}
