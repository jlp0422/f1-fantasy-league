import type { TeamColors } from '@/helpers/wrapped'
import { BOARD, CHALK, FONT_BOARD, FONT_BODY, MUTED } from '../tokens'

export interface PodiumStep {
  // The big number above the step.
  value: number | string
  // The caption inside the step.
  label: string
}

interface Props {
  first: PodiumStep
  second: PodiumStep
  third: PodiumStep
  colors?: Pick<TeamColors, 'secondary'>
}

const numeral = (size: number) => ({
  fontFamily: FONT_BOARD,
  fontWeight: 900,
  fontSize: size,
  lineHeight: 0.9,
})

const TAGS: Record<number, string> = { 1: '1ST', 2: '2ND', 3: '3RD' }

function Step({
  step,
  place,
  height,
  numberSize,
  placeColor,
}: {
  step: PodiumStep
  place: number
  height: number
  numberSize: number
  placeColor: string
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
      }}
    >
      <span style={numeral(numberSize)}>{step.value}</span>
      <div
        style={{
          width: '100%',
          height,
          background: BOARD,
          borderRadius: '4px 4px 0 0',
          color: CHALK,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          paddingTop: 12,
          boxSizing: 'border-box',
        }}
      >
        <span
          style={{
            fontFamily: FONT_BOARD,
            fontWeight: 900,
            fontSize: 16,
            lineHeight: 1,
            letterSpacing: '0.12em',
            color: placeColor,
          }}
        >
          {TAGS[place]}
        </span>
        <span
          style={{
            fontFamily: FONT_BODY,
            fontSize: 16,
            textAlign: 'center',
            padding: '6px 6px 0',
          }}
        >
          {step.label}
        </span>
      </div>
    </div>
  )
}

export default function Podium({ first, second, third, colors }: Props) {
  const accent = colors?.secondary ?? CHALK
  return (
    <div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          alignItems: 'end',
          gap: 6,
        }}
      >
        <Step
          step={second}
          place={2}
          height={150}
          numberSize={64}
          placeColor={MUTED}
        />
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <svg
            width='48'
            height='44'
            viewBox='0 0 48 44'
            role='img'
            aria-label='Trophy'
          >
            <path
              d='M12 4h24v10c0 8-5 14-12 14S12 22 12 14z'
              fill={accent}
              stroke={BOARD}
              strokeWidth='3'
            />
            <path
              d='M12 8H4c0 8 4 12 9 12M36 8h8c0 8-4 12-9 12'
              fill='none'
              stroke={BOARD}
              strokeWidth='3'
            />
            <rect x='20' y='28' width='8' height='8' fill={BOARD} />
            <rect x='14' y='36' width='20' height='6' rx='1' fill={BOARD} />
          </svg>
          <Step
            step={first}
            place={1}
            height={210}
            numberSize={84}
            placeColor={accent}
          />
        </div>
        <Step
          step={third}
          place={3}
          height={110}
          numberSize={64}
          placeColor={MUTED}
        />
      </div>
      <div style={{ height: 10, background: BOARD }} />
    </div>
  )
}
