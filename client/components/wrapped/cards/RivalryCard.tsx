import type { H2H, TeamColors } from '@/helpers/wrapped'
import { teamLabel } from '@/helpers/wrapped'
import type { TeamRef } from '@/helpers/wrapped/types'
import LiveryCar from '../art/LiveryCar'
import { BOARD } from '../tokens'
import StatCard from './StatCard'
import { Board, Slot, TextPanel, fitSize, fmt, onBoard } from './shared'
import type { CardProps } from './shared'

const DRS_GREEN = '#22C55E'
const SCREEN = '#111315'

interface Rival {
  team: TeamRef
  h2h: H2H
}

function RivalBoard({
  rival,
  colors,
  position,
}: {
  rival: Rival
  colors: TeamColors | undefined
  position: number | undefined
}) {
  const heading = `vs ${teamLabel(rival.team)}${
    position ? `, P${position}` : ''
  }`
  const { wins, losses, ties } = rival.h2h
  const record = `W ${wins}  L ${losses}${ties > 0 ? `  T ${ties}` : ''}`
  return (
    <Board margin='0' flat>
      <Slot
        size={fitSize(heading, 26, 300)}
        weight={700}
        lineHeight={1.1}
        padding='6px 14px 4px'
        color={colors ? onBoard(colors) : undefined}
      >
        {heading}
      </Slot>
      <Slot size={fitSize(record, 62)} padding='4px 14px 0'>
        {record}
      </Slot>
    </Board>
  )
}

export default function RivalryCard({ team, data }: CardProps) {
  const { ahead, behind } = team.rivals
  const lookup = (rival: Rival | null) =>
    rival ? data.teams.find((t) => t.team.id === rival.team.id) : undefined
  const aheadTeam = lookup(ahead)
  const behindTeam = lookup(behind)
  // Nose to tail: the team behind is on the left, chasing the one ahead.
  const chaser = ahead ? team : behindTeam ?? team
  const leader = ahead ? aheadTeam ?? team : team
  const gap = ahead ? team.gapAhead : team.gapBehind

  return (
    <StatCard
      team={team}
      variant={1}
      title='Your closest rivals'
      fact={team.copy.rivalry}
    >
      <div
        style={{
          margin: '18px 0 0',
          padding: '0 12px',
          display: 'flex',
          alignItems: 'flex-end',
          gap: 6,
        }}
      >
        <div style={{ width: 178 }}>
          <LiveryCar colors={chaser.colors} />
        </div>
        <div style={{ width: 178 }}>
          <LiveryCar colors={leader.colors} />
        </div>
      </div>
      {gap !== null && (
        <div
          style={{
            margin: '4px 24px 0',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span
            style={{
              background: DRS_GREEN,
              color: SCREEN,
              fontFamily:
                'var(--font-board, "Big Shoulders Display"), sans-serif',
              fontWeight: 900,
              fontSize: 18,
              padding: '2px 8px',
              borderRadius: 2,
            }}
          >
            DRS
          </span>
          <span
            aria-hidden='true'
            style={{
              flex: 1,
              height: 4,
              background: `repeating-linear-gradient(90deg, ${DRS_GREEN} 0 10px, transparent 10px 18px)`,
            }}
          />
          <TextPanel
            as='span'
            style={{
              alignSelf: 'center',
              padding: '4px 10px',
              fontSize: 16,
              fontWeight: 600,
            }}
          >
            {fmt(gap)} {gap === 1 ? 'point' : 'points'}
          </TextPanel>
        </div>
      )}
      <div
        style={{
          margin: '20px 20px 0',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          color: BOARD,
        }}
      >
        {ahead && (
          <RivalBoard
            rival={ahead}
            colors={aheadTeam?.colors}
            position={aheadTeam?.position}
          />
        )}
        {behind && (
          <RivalBoard
            rival={behind}
            colors={behindTeam?.colors}
            position={behindTeam?.position}
          />
        )}
      </div>
    </StatCard>
  )
}
