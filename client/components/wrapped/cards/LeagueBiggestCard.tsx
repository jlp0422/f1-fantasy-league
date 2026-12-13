import { teamLabel } from '@/helpers/wrapped'
import CircuitArt from '../art/CircuitArt'
import {
  CardShell,
  Board,
  Fact,
  Heading,
  Slot,
  accentOf,
  fitSize,
  fmt,
  raceLabel,
} from './shared'
import type { LeagueCardProps } from './shared'

// The biggest single round of the year, in the livery of the team that
// scored it.
export default function LeagueBiggestCard({ team, data }: LeagueCardProps) {
  const big = data.league.biggestWeekend
  const owner = data.teams.find((t) => t.team.id === big.teamId) ?? team
  if (!owner) return null
  const race = raceLabel(big, big.round)
  const points = `+${fmt(big.points)}`
  const name = teamLabel(owner.team)
  return (
    <CardShell colors={owner.colors} variant={0}>
      <Heading>The biggest round of the year</Heading>
      <div style={{ margin: '8px 20px 0' }}>
        <CircuitArt location={big.location} season={data.season} />
      </div>
      <Board margin='4px 20px 0' flat>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '96px minmax(0, 1fr)',
            gap: 6,
          }}
        >
          <Slot
            size={46}
            weight={700}
            padding='8px 0 4px'
            style={{ textAlign: 'center' }}
          >
            R{big.round}
          </Slot>
          <Slot
            size={fitSize(race, 46, 170)}
            weight={700}
            padding='8px 14px 4px'
          >
            {race}
          </Slot>
        </div>
        <Slot
          size={fitSize(points, 150)}
          lineHeight={0.9}
          padding='4px 16px 0'
          color={accentOf(owner.colors)}
        >
          {points}
        </Slot>
        <Slot size={fitSize(name, 40)} weight={700} padding='6px 14px 4px'>
          {name}
        </Slot>
      </Board>
      <Fact style={{ marginTop: 20 }}>
        {data.league.copy['league-biggest']}
      </Fact>
    </CardShell>
  )
}
