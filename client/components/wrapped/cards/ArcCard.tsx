import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts'
import { readableInk } from '../Livery'
import TimingScreen from '../art/TimingScreen'
import { CHALK, FONT_BODY, MUTED, SCREEN_BORDER } from '../tokens'
import StatCard from './StatCard'
import { TextPanel, accentOf } from './shared'
import type { CardProps } from './shared'

const OTHERS = '#5A6068'
const CHART_HEIGHT = 275

const headline = (arc: number[]): string => {
  if (arc.length === 0) return ''
  const first = arc[0]
  const last = arc[arc.length - 1]
  const led = arc.filter((p) => p === 1).length
  if (led > 0) return `Led for ${led} ${led === 1 ? 'round' : 'rounds'}`
  const best = Math.min(...arc)
  if (best < Math.min(first, last)) return `Peaked at P${best}`
  return `Started P${first}, finished P${last}`
}

export default function ArcCard({ team, data }: CardProps) {
  const id = team.team.id
  const teamCount = data.teams.length
  const rounds = team.arc.length
  // Real round numbers: a cancelled round leaves a gap (2026 ends at R24).
  const roundAt = (i: number) => data.arcRounds[i] ?? i + 1
  const rows = Array.from({ length: rounds }, (_, i) => {
    const row: Record<string, number> = { round: roundAt(i) }
    data.teams.forEach((t) => {
      row[`t${t.team.id}`] = t.arc[i]
    })
    return row
  })
  const ticks = Array.from({ length: teamCount }, (_, i) => i + 1)
  const others = data.teams.filter((t) => t.team.id !== id)
  const last = team.arc[rounds - 1]
  // A dark livery colour would vanish on the dark panel, so it gets a chalk
  // underlay.
  const needsUnderlay = readableInk(team.colors.primary) === 'light'
  const headlineText = headline(team.arc)

  return (
    <StatCard
      team={team}
      variant={1}
      title='Your season, round by round'
      fact={team.copy.arc}
    >
      {headlineText && (
        <TextPanel
          as='h2'
          style={{
            margin: '8px 20px 0',
            fontFamily:
              'var(--font-board, "Big Shoulders Display"), sans-serif',
            fontWeight: 900,
            fontSize: 44,
            lineHeight: 0.95,
            textTransform: 'uppercase',
          }}
        >
          {headlineText}
        </TextPanel>
      )}
      <div style={{ margin: '22px 20px 0' }}>
        <TimingScreen
          roundsCompleted={data.roundsCompleted}
          totalRounds={data.totalRounds}
          complete={data.isComplete}
        >
          <div
            role='img'
            aria-label={`Standings position after each of ${rounds} rounds, finishing ${
              last ? `P${last}` : 'unplaced'
            }`}
          >
            <ResponsiveContainer width='100%' height={CHART_HEIGHT}>
              <LineChart
                data={rows}
                margin={{ top: 14, right: 14, bottom: 0, left: 0 }}
              >
                <CartesianGrid
                  horizontal
                  vertical={false}
                  stroke={SCREEN_BORDER}
                />
                <XAxis
                  dataKey='round'
                  ticks={[roundAt(0), roundAt(rounds - 1)]}
                  tickFormatter={(v: number) => `R${v}`}
                  stroke={MUTED}
                  tick={{ fill: MUTED, fontSize: 15, fontFamily: FONT_BODY }}
                  tickLine={false}
                  axisLine={false}
                  interval={0}
                />
                <YAxis
                  reversed
                  domain={[1, teamCount]}
                  ticks={ticks}
                  allowDecimals={false}
                  width={34}
                  tickFormatter={(v: number) => `P${v}`}
                  tick={{ fill: MUTED, fontSize: 15, fontFamily: FONT_BODY }}
                  tickLine={false}
                  axisLine={false}
                />
                {others.map((t) => (
                  <Line
                    key={t.team.id}
                    type='stepAfter'
                    dataKey={`t${t.team.id}`}
                    stroke={OTHERS}
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                ))}
                {needsUnderlay && (
                  <Line
                    type='stepAfter'
                    dataKey={`t${id}`}
                    stroke={CHALK}
                    strokeWidth={9}
                    dot={false}
                    isAnimationActive={false}
                    legendType='none'
                  />
                )}
                <Line
                  type='stepAfter'
                  dataKey={`t${id}`}
                  stroke={team.colors.primary}
                  strokeWidth={5}
                  strokeLinejoin='round'
                  dot={false}
                  isAnimationActive={false}
                />
                {last !== undefined && (
                  <ReferenceDot
                    x={roundAt(rounds - 1)}
                    y={last}
                    r={7}
                    fill={accentOf(team.colors)}
                    stroke='none'
                    ifOverflow='extendDomain'
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </TimingScreen>
      </div>
    </StatCard>
  )
}
