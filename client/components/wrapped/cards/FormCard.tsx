import LiveryCar from '../art/LiveryCar'
import Podium from '../art/Podium'
import PitBoard from '../PitBoard'
import { BOARD } from '../tokens'
import StatCard from './StatCard'
import { accentOf } from './shared'
import type { CardProps } from './shared'

export default function FormCard({ team }: CardProps) {
  const { roundWins, podiumRounds, longestTopThreeStreak: streak } = team.form
  const streakText =
    streak.fromRound === streak.toRound
      ? `STREAK R${streak.fromRound}`
      : `STREAK R${streak.fromRound}–R${streak.toRound}`
  return (
    <StatCard
      team={team}
      variant={0}
      title='Your form, round by round'
      fact={team.copy.form}
    >
      <div style={{ margin: '24px 20px 0' }}>
        <Podium
          colors={{ secondary: accentOf(team.colors) }}
          first={{ value: roundWins, label: 'Round wins' }}
          second={{ value: podiumRounds, label: 'Top-three rounds' }}
          third={{ value: streak.length, label: 'Top three in a row' }}
        />
      </div>
      <div style={{ margin: '0 20px', height: 10, background: BOARD }} />
      <div style={{ margin: '10px 20px 0', width: 300 }}>
        <LiveryCar colors={team.colors} />
      </div>
      {streak.length > 0 && (
        <div style={{ margin: '18px 20px 0' }}>
          <PitBoard rows={[{ text: streakText, size: 'md' }]} />
        </div>
      )}
    </StatCard>
  )
}
