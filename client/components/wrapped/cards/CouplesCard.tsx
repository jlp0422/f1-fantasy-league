import { teamLabel } from '@/helpers/wrapped'
import Chequer from '../art/Chequer'
import LiveryCar from '../art/LiveryCar'
import {
  BOARD,
  CHALK,
  FONT_BOARD,
  FONT_BODY,
  MUTED,
  SELF_ROW,
  SLOT,
} from '../tokens'
import { COPY_SIZE, TOP_INSET, accentOf, fitSize, fmt } from './shared'
import type { LeagueCardProps } from './shared'

// Households ranked by combined points: one board row per couple, with each
// of its teams under the couple name. The watched team's couple is outlined.
export default function CouplesCard({ team, data }: LeagueCardProps) {
  const { couples } = data
  if (couples.length === 0) return null
  const copy = data.league.copy.couples
  // More couples than fit comfortably step down a little.
  const dense = couples.length > 4
  const title = 'Couples standings'

  return (
    <div
      style={{
        position: 'relative',
        height: '100%',
        overflow: 'hidden',
        background: BOARD,
        color: CHALK,
        fontFamily: FONT_BODY,
        display: 'flex',
        flexDirection: 'column',
        paddingTop: TOP_INSET,
        boxSizing: 'border-box',
      }}
    >
      <h2
        aria-label={title}
        style={{
          margin: '8px 24px 0',
          fontFamily: FONT_BOARD,
          fontWeight: 900,
          fontSize: fitSize('STANDINGS', 54, 340),
          lineHeight: 0.9,
          textTransform: 'uppercase',
        }}
      >
        <span aria-hidden='true' style={{ display: 'block' }}>
          Couples
        </span>
        <span aria-hidden='true' style={{ display: 'block' }}>
          Standings
        </span>
      </h2>
      <p
        style={{
          margin: '6px 24px 0',
          fontSize: 18,
          lineHeight: 1.1,
          fontWeight: 600,
          color: MUTED,
        }}
      >
        Teams paired by principal last name
      </p>

      <ol
        aria-label='Couples standings'
        style={{
          listStyle: 'none',
          padding: 0,
          margin: '12px 20px 0',
          display: 'flex',
          flexDirection: 'column',
          gap: dense ? 4 : 6,
        }}
      >
        {couples.map((c) => {
          const mine =
            team !== null && c.teams.some((t) => t.id === team.team.id)
          return (
            <li
              key={c.lastName}
              aria-current={mine ? 'true' : undefined}
              style={{
                background: mine ? SELF_ROW : SLOT,
                borderRadius: 4,
                padding: dense ? '4px 10px 4px 8px' : '6px 12px 6px 10px',
                boxShadow: mine ? `0 0 0 2px ${CHALK}` : 'none',
                display: 'flex',
                flexDirection: 'column',
                gap: dense ? 1 : 3,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  fontFamily: FONT_BOARD,
                  textTransform: 'uppercase',
                }}
              >
                <span
                  style={{
                    minWidth: 38,
                    textAlign: 'center',
                    background: CHALK,
                    color: '#111315',
                    borderRadius: 2,
                    fontWeight: 900,
                    fontSize: 24,
                    lineHeight: 1.1,
                  }}
                >
                  P{c.position}
                </span>
                <span
                  style={{
                    flex: 1,
                    minWidth: 0,
                    fontWeight: 900,
                    fontSize: fitSize(c.name, 32, 200),
                    whiteSpace: 'nowrap',
                  }}
                >
                  {c.name}
                </span>
                <span
                  style={{
                    fontWeight: 700,
                    fontSize: 28,
                    lineHeight: 1,
                    color: c.position === 1 ? accentFor(data, c) : CHALK,
                  }}
                >
                  {fmt(c.points)}
                  <span style={{ fontSize: 16, marginLeft: 4, color: MUTED }}>
                    PTS
                  </span>
                </span>
              </div>
              {c.teams.map((t) => {
                const owner = data.teams.find((w) => w.team.id === t.id)
                return (
                  <div
                    key={t.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      paddingLeft: 4,
                      minHeight: 24,
                    }}
                  >
                    {owner && (
                      <span
                        aria-hidden='true'
                        style={{ width: 52, flex: 'none' }}
                      >
                        <LiveryCar colors={owner.colors} label='' />
                      </span>
                    )}
                    <span
                      style={{
                        flex: 1,
                        minWidth: 0,
                        fontSize: 18,
                        lineHeight: 1.05,
                      }}
                    >
                      {teamLabel(t)}
                    </span>
                    {owner && (
                      <span
                        style={{
                          fontFamily: FONT_BOARD,
                          fontWeight: 700,
                          fontSize: 20,
                          lineHeight: 1,
                          color: MUTED,
                        }}
                      >
                        {fmt(owner.points)}
                      </span>
                    )}
                  </div>
                )
              })}
            </li>
          )
        })}
      </ol>

      {copy && (
        <p
          style={{
            margin: '14px 24px 0',
            fontSize: COPY_SIZE,
            lineHeight: 1.28,
            maxWidth: 346,
          }}
        >
          {copy}
        </p>
      )}

      <Chequer size={22} style={{ marginTop: 'auto', width: '100%' }} />
    </div>
  )
}

const accentFor = (
  data: LeagueCardProps['data'],
  couple: { teams: { id: number }[] }
): string => {
  const lead = data.teams.find((t) => t.team.id === couple.teams[0].id)
  return lead ? accentOf(lead.colors) : CHALK
}
