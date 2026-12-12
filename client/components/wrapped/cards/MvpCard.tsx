import { useState } from 'react'
import LiveryCar from '../art/LiveryCar'
import Chequer from '../art/Chequer'
import { BOARD, CHALK, FONT_BOARD } from '../tokens'
import StatCard from './StatCard'
import {
  Board,
  Slot,
  accentOf,
  fitSize,
  fmt,
  inkFor,
  percent,
  surname,
} from './shared'
import type { CardProps } from './shared'
import type { TeamColors } from '@/helpers/wrapped'

// Helmet in team colours with the driver's headshot cropped into the visor.
function Helmet({
  colors,
  imageUrl,
  name,
}: {
  colors: TeamColors
  imageUrl: string | null
  name: string
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showImage = imageUrl !== null && failedUrl !== imageUrl
  return (
    <div
      style={{ position: 'relative', width: 190, height: 170, flex: 'none' }}
    >
      <svg
        width='190'
        height='170'
        viewBox='0 0 190 170'
        role='img'
        aria-label='Driver helmet in team colours'
      >
        <ellipse cx='96' cy='160' rx='80' ry='7' fill='rgba(0,0,0,0.22)' />
        <path
          d='M20 104 C20 50 60 16 108 16 C152 16 178 48 178 92 L178 128 C178 142 168 150 154 150 L44 150 C30 150 20 140 20 126 Z'
          fill={CHALK}
          stroke={BOARD}
          strokeWidth='4'
        />
        <path
          d='M20 104 C40 96 90 92 178 100 L178 118 C120 112 60 114 22 124 Z'
          fill={colors.primary}
        />
        <path
          d='M60 30 C90 18 140 20 168 50 L150 54 C126 34 92 32 66 42 Z'
          fill={colors.secondary}
        />
        <path
          d='M70 52 L174 52 C178 62 178 80 176 92 L80 92 C68 92 62 80 64 68 C65 58 67 52 70 52 Z'
          fill={BOARD}
        />
      </svg>
      {showImage && (
        <div
          style={{
            position: 'absolute',
            left: 74,
            top: 58,
            width: 98,
            height: 28,
            overflow: 'hidden',
            borderRadius: '10px 6px 6px 10px',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={`${name}, in the helmet visor`}
            onError={() => setFailedUrl(imageUrl)}
            // An error that fires before hydration never reaches onError.
            ref={(img) => {
              if (img && img.complete && img.naturalWidth === 0) {
                setFailedUrl(imageUrl)
              }
            }}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center 22%',
            }}
          />
        </div>
      )}
    </div>
  )
}

export default function MvpCard({ team }: CardProps) {
  const { mvp, colors } = team
  const name = surname(mvp.driverName)
  const points = `${fmt(mvp.points)} PTS`
  const share = `${percent(mvp.share)}% of your points`
  // No number on file: fall back to the driver's initial on the plate.
  const plate =
    mvp.driverNumber !== null ? String(mvp.driverNumber) : name.charAt(0)
  return (
    <StatCard
      team={team}
      variant={0}
      title='Your MVP'
      fact={team.copy.mvp}
      footer={
        <div style={{ paddingBottom: 18 }}>
          <div style={{ marginLeft: 40, width: 330 }}>
            <LiveryCar colors={colors} />
          </div>
          <Chequer size={14} style={{ width: '100%' }} />
        </div>
      }
    >
      <div
        style={{
          margin: '16px 20px 0',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <Helmet colors={colors} imageUrl={mvp.imageUrl} name={mvp.driverName} />
        <div
          aria-label={`Race number ${plate}`}
          style={{
            width: 112,
            height: 112,
            flex: 'none',
            background: CHALK,
            border: `5px solid ${BOARD}`,
            borderRadius: 10,
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: FONT_BOARD,
            fontWeight: 900,
            fontSize: plate.length > 2 ? 60 : 92,
            lineHeight: 1,
            color: inkFor(colors) === 'light' ? colors.primary : BOARD,
          }}
        >
          {plate}
        </div>
      </div>
      <Board margin='20px 20px 0'>
        <Slot size={fitSize(name, 84)}>{name}</Slot>
        <Slot size={60} color={accentOf(colors)}>
          {points}
        </Slot>
        <Slot size={fitSize(share, 32)} weight={700} padding='6px 14px 4px'>
          {share}
        </Slot>
      </Board>
    </StatCard>
  )
}
