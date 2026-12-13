import { useState } from 'react'
import { HAS_IMAGES_BY_SEASON } from '@/constants/index'
import { getCloudinaryCarUrl } from '@/helpers/cars'
import LiveryCar from '../art/LiveryCar'
import { BOARD, CHALK, FONT_BOARD } from '../tokens'
import { Board, CardShell } from './shared'
import type { CardProps } from './shared'

// Long names step down so the card still fits a phone screen.
const nameSize = (name: string): number =>
  name.length <= 14 ? 92 : name.length <= 22 ? 68 : 58

// The intro: team name, principal and the car. Uses the real car photo when
// the season has images, otherwise the livery car.
export default function IntroCard({ team, data }: CardProps) {
  const { colors } = team
  const photoUrl = HAS_IMAGES_BY_SEASON[data.season]
    ? getCloudinaryCarUrl(team.team.normalized, data.season, { format: 'webp' })
    : null
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showPhoto = photoUrl !== null && failedUrl !== photoUrl

  return (
    <CardShell colors={colors} variant={0}>
      <div
        style={{
          padding: '28px 24px 0',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <p style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          Your {data.season} season
        </p>
        <h1
          style={{
            margin: 0,
            fontFamily: FONT_BOARD,
            fontWeight: 900,
            fontSize: nameSize(team.team.name),
            lineHeight: 0.86,
            textTransform: 'uppercase',
            letterSpacing: -1,
            overflowWrap: 'anywhere',
          }}
        >
          {team.team.name}
        </h1>
        {team.team.principal && (
          <p style={{ margin: '10px 0 0', fontSize: 19, fontWeight: 600 }}>
            Team principal {team.team.principal}
          </p>
        )}
      </div>

      {showPhoto ? (
        <div style={{ margin: '28px 0 0 24px', width: 200, lineHeight: 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoUrl}
            alt={`${team.team.name} car livery`}
            onError={() => setFailedUrl(photoUrl)}
            // An error that fires before hydration never reaches onError.
            ref={(img) => {
              if (img && img.complete && img.naturalWidth === 0) {
                setFailedUrl(photoUrl)
              }
            }}
            style={{
              width: 200,
              height: 200,
              objectFit: 'cover',
              borderRadius: 6,
              border: `4px solid ${BOARD}`,
              boxSizing: 'border-box',
            }}
          />
        </div>
      ) : (
        <div style={{ margin: '40px 0 0 16px', width: 470 }}>
          <LiveryCar colors={colors} />
        </div>
      )}
      <div
        aria-hidden='true'
        style={{
          margin: '0 24px',
          height: 4,
          background: `repeating-linear-gradient(90deg, ${CHALK} 0 18px, transparent 18px 36px)`,
          opacity: 0.7,
        }}
      />

      <div
        style={{
          marginTop: 'auto',
          padding: '0 24px 40px',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        {team.copy.intro && (
          <Board
            margin='0'
            animate={false}
            flat
            style={{
              alignSelf: 'flex-start',
              maxWidth: 330,
              padding: '14px 18px 12px',
              gap: 0,
              color: CHALK,
              borderRadius: 4,
              fontSize: 23,
              lineHeight: 1.25,
            }}
          >
            {team.copy.intro}
          </Board>
        )}
        <p
          style={{
            margin: 0,
            fontSize: 17,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          Tap to start
          <svg
            width='16'
            height='16'
            viewBox='0 0 16 16'
            fill='none'
            stroke='currentColor'
            strokeWidth='2.2'
            strokeLinecap='round'
            strokeLinejoin='round'
            aria-hidden='true'
          >
            <path d='M6 3l5 5-5 5' />
          </svg>
        </p>
      </div>
    </CardShell>
  )
}
