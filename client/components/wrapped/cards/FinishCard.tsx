import { towerRows } from '@/helpers/wrapped/story'
import TimingTower from '../art/TimingTower'
import StatCard from './StatCard'
import { Board, Slot, accentOf, fitSize, fmt, percent } from './shared'
import type { CardProps } from './shared'
import { CHALK } from '../tokens'

export default function FinishCard({ team, data }: CardProps) {
  const title = data.isComplete
    ? 'You finished the season'
    : `You are P${team.position} after round ${data.roundsCompleted}`
  const place = `P${team.position}`
  const points = `${fmt(team.points)} PTS`
  const share = `${percent(team.leagueShare)}% of all points`
  return (
    <StatCard team={team} variant={1} title={title} fact={team.copy.finish}>
      <Board>
        <Slot size={fitSize(place, 200)} lineHeight={0.9} padding='4px 16px 0'>
          {place}
        </Slot>
        <Slot size={fitSize(points, 72)} color={accentOf(team.colors)}>
          {points}
        </Slot>
        <Slot size={fitSize(share, 44)} weight={700} color={CHALK}>
          {share}
        </Slot>
      </Board>
      <div style={{ margin: '22px 20px 0' }}>
        <TimingTower
          rows={towerRows(data, team.team.id)}
          colors={{ secondary: accentOf(team.colors) }}
          label='Timing tower, around your team'
        />
      </div>
    </StatCard>
  )
}
