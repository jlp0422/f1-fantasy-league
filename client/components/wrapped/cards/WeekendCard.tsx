import type { WeekendStat } from '@/helpers/wrapped/stats'
import type { LiveryVariant } from '../Livery'
import CircuitArt from '../art/CircuitArt'
import Flag from '../art/Flag'
import { FONT_BOARD, YELLOW_FLAG } from '../tokens'
import StatCard from './StatCard'
import {
  Board,
  Slot,
  TextPanel,
  accentOf,
  fitSize,
  fmt,
  raceLabel,
  surname,
} from './shared'
import type { CardProps } from './shared'

const driverLine = (d: WeekendStat['drivers'][number]): string => {
  if (d.finish === null) return `${surname(d.name)}, DNF`
  if (d.grid === null) return `${surname(d.name)}, P${d.finish}`
  return `${surname(d.name)}, P${d.finish} from P${d.grid}`
}

interface Props extends CardProps {
  kind: 'best' | 'worst'
}

// Best and worst weekend share one layout: circuit art, a board with round,
// race and points, and a line per driver.
export default function WeekendCard({ team, data, kind }: Props) {
  const weekend = team[kind]
  const isBest = kind === 'best'
  const race = raceLabel(weekend, weekend.round)
  const round = `R${weekend.round}`
  const points = `${weekend.points >= 0 ? '+' : ''}${fmt(weekend.points)}`
  const variant: LiveryVariant = isBest ? 0 : 1
  return (
    <StatCard
      team={team}
      variant={variant}
      title={isBest ? 'Your best weekend' : 'Your toughest weekend'}
      fact={team.copy[kind]}
    >
      <div style={{ margin: '8px 20px 0' }}>
        <CircuitArt location={weekend.location} season={data.season}>
          {!isBest && <Flag kind='yellow' width={56} />}
        </CircuitArt>
      </div>
      <Board margin='4px 20px 0'>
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
            {round}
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
          color={isBest ? accentOf(team.colors) : YELLOW_FLAG}
        >
          {points}
        </Slot>
      </Board>
      <TextPanel
        style={{
          margin: '14px 20px 0',
          alignSelf: 'stretch',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          padding: '10px 14px',
        }}
      >
        {weekend.drivers.map((d) => (
          <div
            key={d.name}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              gap: 12,
              borderBottom: '2px solid rgba(242, 243, 245, 0.3)',
              paddingBottom: 6,
            }}
          >
            <span style={{ fontSize: 20, fontWeight: 600 }}>
              {driverLine(d)}
            </span>
            <span
              style={{ fontFamily: FONT_BOARD, fontWeight: 900, fontSize: 30 }}
            >
              {fmt(d.points)}
            </span>
          </div>
        ))}
      </TextPanel>
    </StatCard>
  )
}
