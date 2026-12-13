import LiveryCar from '../art/LiveryCar'
import Flag from '../art/Flag'
import TimingTower from '../art/TimingTower'
import {
  formatRounds,
  summariseRetirements,
} from '@/helpers/wrapped/retirements'
import type { RetirementRow } from '@/helpers/wrapped/retirements'
import type { TimingTowerRow } from '../art/TimingTower'
import { RED_FLAG } from '../tokens'
import StatCard from './StatCard'
import { Board, Slot, surname, TOP_INSET } from './shared'
import type { CardProps } from './shared'

function Smoke() {
  return (
    <svg width='70' height='60' viewBox='0 0 70 60' aria-hidden='true'>
      <circle cx='18' cy='44' r='12' fill='#8A9098' opacity='0.7' />
      <circle cx='36' cy='28' r='15' fill='#8A9098' opacity='0.5' />
      <circle cx='56' cy='12' r='11' fill='#8A9098' opacity='0.35' />
    </svg>
  )
}

const rowFor = (r: RetirementRow, color: string): TimingTowerRow => {
  const who = surname(r.driverName)
  if (r.kind === 'driver') {
    return {
      pos: `×${r.rounds.length}`,
      code: who,
      color,
      gap: formatRounds(r.rounds),
      gapColor: RED_FLAG,
      isSelf: r.costliest,
    }
  }
  return {
    pos: `R${r.rounds[0]}`,
    code: r.location ? `${who}, ${r.location}` : who,
    color,
    gap: 'RETIRED',
    gapColor: RED_FLAG,
    isSelf: r.costliest,
  }
}

export default function DnfsCard({ team }: CardProps) {
  const { count, costliest, list } = team.dnfs
  const { rows, hiddenDnfs } = summariseRetirements(list, costliest)
  const grouped = rows.some((r) => r.kind === 'driver')
  const towerRows: TimingTowerRow[] = rows.map((r) =>
    rowFor(r, team.colors.primary)
  )
  if (hiddenDnfs > 0) {
    towerRows.push({
      pos: `+${hiddenDnfs}`,
      code: 'More retirements',
      color: team.colors.primary,
      gap: '',
      isSelf: false,
    })
  }
  return (
    <StatCard
      team={team}
      variant={1}
      title="Cars that didn't make it home"
      fact={team.copy.dnfs}
      footer={
        <div
          style={{
            padding: '0 0 20px 24px',
            display: 'flex',
            alignItems: 'flex-end',
            gap: 6,
          }}
        >
          <div
            style={{
              width: 250,
              transform: 'rotate(-4deg)',
              transformOrigin: 'left bottom',
            }}
          >
            <LiveryCar colors={team.colors} />
          </div>
          {count > 0 && <Smoke />}
        </div>
      }
    >
      <div
        style={{
          position: 'absolute',
          top: TOP_INSET + 8,
          right: 24,
          pointerEvents: 'none',
        }}
      >
        <Flag kind='red' width={60} />
      </div>
      <Board
        margin='24px 20px 0'
        flat
        style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}
      >
        <Slot size={170} lineHeight={0.9} padding='4px 16px 0'>
          {count}
        </Slot>
        <Slot
          size={52}
          color={RED_FLAG}
          padding='6px 14px 4px'
          style={{ flex: 1 }}
        >
          {count === 1 ? 'DNF' : 'DNFs'}
        </Slot>
      </Board>
      {towerRows.length > 0 && (
        <div style={{ margin: '16px 20px 0' }}>
          <TimingTower
            label='Retirements'
            rows={towerRows}
            gapWidth={grouped ? 140 : 76}
          />
        </div>
      )}
    </StatCard>
  )
}
