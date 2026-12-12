import type { Verdict } from '@/helpers/wrapped/draft'
import Tyre from '../art/Tyre'
import { FONT_BOARD, RED_FLAG } from '../tokens'
import StatCard from './StatCard'
import {
  Board,
  Slot,
  accentOf,
  fitSize,
  labelStyle,
  ordinal,
  surname,
} from './shared'
import type { CardProps } from './shared'

function Fact2({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        background: '#282C30',
        borderRadius: 3,
        padding: '6px 14px 4px',
        color: '#F2F3F5',
        minWidth: 0,
      }}
    >
      <span style={labelStyle}>{label}</span>
      <span
        style={{
          fontFamily: FONT_BOARD,
          fontWeight: 700,
          fontSize: 30,
          lineHeight: 1,
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
        }}
      >
        {value}
      </span>
    </div>
  )
}

function VerdictBoard({
  kind,
  verdict,
  color,
  margin,
}: {
  kind: 'steal' | 'bust'
  verdict: Verdict
  color: string
  margin: string
}) {
  const name = surname(verdict.driverName)
  return (
    <Board margin={margin} flat>
      <Slot
        size={40}
        color={color}
        padding='8px 14px 4px'
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {kind === 'steal' ? 'Steal' : 'Bust'}
        <Tyre compound={kind === 'steal' ? 'soft' : 'hard-worn'} />
      </Slot>
      <Slot size={fitSize(name, 74)}>{name}</Slot>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: 6,
        }}
      >
        <Fact2 label='Drafted' value={`Pick ${verdict.pickNumber}`} />
        <Fact2
          label='Scored like'
          value={`${ordinal(verdict.pointsRank)} best`}
        />
      </div>
    </Board>
  )
}

export default function DraftCard({ team }: CardProps) {
  const { steal, bust } = team.draft
  return (
    <StatCard
      team={team}
      variant={1}
      title='How your draft aged'
      fact={team.copy.draft}
    >
      {steal && (
        <VerdictBoard
          kind='steal'
          verdict={steal}
          color={accentOf(team.colors)}
          margin='18px 20px 0'
        />
      )}
      {bust && (
        <VerdictBoard
          kind='bust'
          verdict={bust}
          color={RED_FLAG}
          margin={steal ? '14px 20px 0' : '18px 20px 0'}
        />
      )}
    </StatCard>
  )
}
