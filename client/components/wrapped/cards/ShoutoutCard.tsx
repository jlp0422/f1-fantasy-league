import { teamLabel } from '@/helpers/wrapped'
import AwardIcon from '../art/AwardIcon'
import Chequer from '../art/Chequer'
import LiveryCar from '../art/LiveryCar'
import { BOARD, CHALK, FONT_BOARD } from '../tokens'
import {
  Board,
  CardShell,
  Fact,
  Slot,
  TextPanel,
  accentOf,
  fitSize,
  inkFor,
} from './shared'
import type { LeagueCardProps } from './shared'

// One award, in the livery of the team that won it. The `team` prop is the
// team being watched; the card shows the shoutout team's colours.
export default function ShoutoutCard({
  team,
  data,
  shoutoutIndex = 0,
}: LeagueCardProps) {
  const shoutout = data.shoutouts[shoutoutIndex]
  if (!shoutout) return null
  const owner = data.teams.find((t) => t.team.id === shoutout.teamId) ?? team
  if (!owner) return null
  const { colors } = owner
  const accent = accentOf(colors)
  const name = teamLabel(owner.team)
  const ring = inkFor(colors) === 'dark' ? BOARD : CHALK

  return (
    <CardShell colors={colors} variant={0}>
      <div
        style={{
          margin: '20px 24px 0',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <div aria-hidden='true' style={{ display: 'flex', gap: 6 }}>
          {data.teams.map((t) => {
            const current = t.team.id === shoutout.teamId
            return (
              <div
                key={t.team.id}
                style={{
                  width: current ? 28 : 14,
                  height: 14,
                  borderRadius: 7,
                  background: t.colors.primary,
                  outline: current ? `2px solid ${ring}` : 'none',
                  boxShadow: `inset 0 0 0 1px ${ring}`,
                }}
              />
            )
          })}
        </div>
        <TextPanel
          as='span'
          style={{ padding: '5px 10px', fontSize: 17, fontWeight: 600 }}
        >
          Shoutout {shoutoutIndex + 1} of {data.shoutouts.length}
        </TextPanel>
      </div>

      <TextPanel
        as='h2'
        style={{
          margin: '14px 20px 0',
          fontFamily: FONT_BOARD,
          fontWeight: 900,
          fontSize: fitSize(name, 64, 300),
          padding: '10px 14px 8px',
          lineHeight: 0.9,
          textTransform: 'uppercase',
        }}
      >
        {name}
      </TextPanel>

      <Board margin='22px 20px 0'>
        <Slot
          size={fitSize(shoutout.title, 52)}
          color={accent}
          padding='8px 14px 4px'
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          {shoutout.title}
          <AwardIcon award={shoutout.award} colors={{ secondary: accent }} />
        </Slot>
        <Slot
          size={fitSize(shoutout.stat, 140)}
          lineHeight={0.9}
          padding='4px 14px 0'
        >
          {shoutout.stat}
        </Slot>
      </Board>

      <Fact style={{ margin: '20px 20px 0' }}>{shoutout.copy}</Fact>

      <div style={{ marginTop: 'auto', paddingBottom: 18 }}>
        <div style={{ margin: '0 -40px 0 30px', width: 440 }}>
          <LiveryCar colors={colors} />
        </div>
        <Chequer size={18} invert style={{ marginTop: 6, width: '100%' }} />
      </div>
    </CardShell>
  )
}
