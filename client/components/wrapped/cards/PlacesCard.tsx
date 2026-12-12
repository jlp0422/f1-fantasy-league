import GridSlots, {
  GRID_PAD,
  GRID_SLOT_WIDTH,
  GRID_WIDTH,
  gridHeight,
  gridSlot,
} from '../art/GridSlots'
import LiveryCar from '../art/LiveryCar'
import StatCard from './StatCard'
import { Board, Slot, accentOf, fitSize } from './shared'
import type { CardProps } from './shared'
import type { TeamColors } from '@/helpers/wrapped'

// A car parked in a grid slot. Positions share the grid's svg geometry, so
// they are expressed as fractions of its width and height.
function SlotCar({
  n,
  vbHeight,
  colors,
  ghost = false,
}: {
  n: number
  vbHeight: number
  colors: TeamColors
  ghost?: boolean
}) {
  const { x, y } = gridSlot(n)
  return (
    <div
      aria-hidden='true'
      style={{
        position: 'absolute',
        left: `${(x / GRID_WIDTH) * 100}%`,
        top: `calc(${GRID_PAD}px + (100% - ${GRID_PAD * 2}px) * ${
          (y - 6) / vbHeight
        })`,
        width: `${(GRID_SLOT_WIDTH / GRID_WIDTH) * 100}%`,
        opacity: ghost ? 0.35 : 1,
      }}
    >
      <LiveryCar colors={colors} />
    </div>
  )
}

export default function PlacesCard({ team }: CardProps) {
  const { bestClimb, colors, placesGained } = team
  const total = `+${placesGained}`
  const climb = bestClimb
    ? `Best climb R${bestClimb.round}, P${bestClimb.from} to P${bestClimb.to}`
    : null
  return (
    <StatCard
      team={team}
      variant={0}
      title='Places you made up on Sundays'
      fact={team.copy.places}
    >
      {bestClimb && (
        // Capped so the grid (whose height follows its width) leaves room
        // for the board and the fact line on a 390x844 stage.
        <div
          style={{
            margin: '14px auto 0',
            width: 'calc(100% - 40px)',
            maxWidth: 316,
            position: 'relative',
          }}
        >
          <GridSlots
            from={bestClimb.from}
            to={bestClimb.to}
            colors={{ secondary: accentOf(colors) }}
          />
          <SlotCar
            n={bestClimb.from}
            vbHeight={gridHeight(bestClimb.from, bestClimb.to)}
            colors={colors}
            ghost
          />
          <SlotCar
            n={bestClimb.to}
            vbHeight={gridHeight(bestClimb.from, bestClimb.to)}
            colors={colors}
          />
        </div>
      )}
      <Board margin='16px 20px 0' flat>
        <Slot
          size={96}
          lineHeight={0.95}
          padding='4px 14px 0'
          color={accentOf(colors)}
        >
          {total}
        </Slot>
        {climb && (
          <Slot size={fitSize(climb, 26)} weight={700} padding='6px 14px 4px'>
            {climb}
          </Slot>
        )}
      </Board>
    </StatCard>
  )
}
