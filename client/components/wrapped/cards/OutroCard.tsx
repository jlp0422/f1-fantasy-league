import { teamLabel } from '@/helpers/wrapped'
import Link from 'next/link'
import styles from '@/styles/Wrapped.module.css'
import Chequer from '../art/Chequer'
import { BOARD, CHALK, FONT_BOARD, FONT_BODY, MUTED } from '../tokens'
import { COPY_SIZE, fitSize, fmt, onBoard } from './shared'
import type { LeagueCardProps } from './shared'

interface Props extends LeagueCardProps {
  onRestart?: () => void
}

const BUTTON = {
  minHeight: 48,
  minWidth: 44,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: 4,
  fontFamily: FONT_BODY,
  fontSize: 18,
  fontWeight: 600,
  textDecoration: 'none',
  padding: '0 8px',
  boxSizing: 'border-box',
} as const

// The final order as one livery bar per team, sized against the leader.
export default function OutroCard({ team, data, onRestart }: Props) {
  const leaderPoints = data.teams[0]?.points ?? 0
  const copy = team ? team.copy.outro : data.league.copy.outro
  const heading = data.isComplete
    ? `${data.season} final order`
    : `${data.season} standings so far`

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
        // Clears the player's progress bar and close button.
        paddingTop: 58,
        boxSizing: 'border-box',
      }}
    >
      <Chequer size={24} style={{ marginTop: 16 }} />
      <h2
        style={{
          margin: '18px 24px 0',
          fontFamily: FONT_BOARD,
          fontWeight: 900,
          fontSize: fitSize(heading, 60, 340),
          lineHeight: 0.9,
          textTransform: 'uppercase',
        }}
      >
        {heading}
      </h2>
      {copy && (
        <p
          style={{
            margin: '10px 24px 0',
            fontSize: COPY_SIZE,
            lineHeight: 1.28,
            color: MUTED,
          }}
        >
          {copy}
        </p>
      )}

      <ol
        style={{
          listStyle: 'none',
          padding: 0,
          margin: '18px 24px 0',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {data.teams.map((t) => {
          const color = onBoard(t.colors)
          const mine = team !== null && t.team.id === team.team.id
          const width =
            leaderPoints > 0
              ? Math.max(0, Math.round((t.points / leaderPoints) * 100))
              : 0
          return (
            <li
              key={t.team.id}
              style={{ display: 'flex', flexDirection: 'column', gap: 5 }}
            >
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                <span
                  style={{
                    width: 38,
                    fontFamily: FONT_BOARD,
                    fontWeight: 900,
                    fontSize: 24,
                    color,
                  }}
                >
                  P{t.position}
                </span>
                <span
                  style={{
                    flex: 1,
                    minWidth: 0,
                    fontSize: 18,
                    fontWeight: mine ? 600 : 400,
                  }}
                >
                  {teamLabel(t.team)}
                </span>
                <span
                  style={{
                    fontFamily: FONT_BOARD,
                    fontWeight: 700,
                    fontSize: 22,
                  }}
                >
                  {fmt(t.points)}
                </span>
              </div>
              <div
                aria-hidden='true'
                style={{
                  height: 10,
                  borderRadius: 2,
                  background: t.colors.primary,
                  boxShadow: `0 0 0 1px ${color}`,
                  width: `${width}%`,
                }}
              />
            </li>
          )
        })}
      </ol>

      <div
        style={{
          marginTop: 'auto',
          padding: '0 24px 34px',
          display: 'grid',
          gridTemplateColumns: onRestart ? 'repeat(2, minmax(0, 1fr))' : '1fr',
          gap: 10,
        }}
      >
        {onRestart && (
          <button
            type='button'
            onClick={onRestart}
            className={styles.control}
            style={{ ...BUTTON, border: 0, background: CHALK, color: BOARD }}
          >
            Watch again
          </button>
        )}
        <Link
          href={`/${data.season}/standings`}
          className={styles.control}
          style={{ ...BUTTON, border: `2px solid ${CHALK}`, color: CHALK }}
        >
          See full standings
        </Link>
      </div>
    </div>
  )
}
