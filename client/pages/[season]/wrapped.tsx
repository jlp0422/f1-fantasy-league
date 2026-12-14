import Chequer from '@/components/wrapped/art/Chequer'
import { TeamPicker, cardFor, cardInk } from '@/components/wrapped/cards'
import { readableInk } from '@/components/wrapped/Livery'
import StoryPlayer from '@/components/wrapped/StoryPlayer'
import {
  CHALK,
  FONT_BOARD,
  FONT_BODY,
  MUTED,
} from '@/components/wrapped/tokens'
import { getSeasonParam } from '@/helpers/utils'
import { buildWrapped } from '@/helpers/wrapped'
import type { WrappedData } from '@/helpers/wrapped'
import {
  buildLeagueSequence,
  buildSequence,
  resolveInitialTeam,
} from '@/helpers/wrapped/story'
import type { Selection } from '@/helpers/wrapped/story'
import { fetchWrappedInput } from '@/lib/wrapped'
import { IDENTITY_KEY } from '@/pages/[season]/identity'
import styles from '@/styles/Wrapped.module.css'
import { GetServerSidePropsContext } from 'next'
import { Big_Shoulders_Display, Saira_Condensed } from 'next/font/google'
import Head from 'next/head'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

const board = Big_Shoulders_Display({
  subsets: ['latin'],
  weight: ['700', '900'],
  variable: '--font-board',
  display: 'swap',
})
const body = Saira_Condensed({
  subsets: ['latin'],
  weight: ['400', '600'],
  variable: '--font-body',
  display: 'swap',
})

interface Props {
  data: WrappedData
}

const Gate = ({ season }: { season: string }) => (
  <div className={styles.gate}>
    <Chequer size={22} />
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '0 28px',
      }}
    >
      <h1
        style={{
          margin: 0,
          fontFamily: FONT_BOARD,
          fontWeight: 900,
          fontSize: 56,
          lineHeight: 0.92,
          textTransform: 'uppercase',
        }}
      >
        Wrapped unlocks after the final round
      </h1>
      <p
        style={{
          margin: '16px 0 0',
          fontFamily: FONT_BODY,
          fontSize: 20,
          color: MUTED,
        }}
      >
        Come back when the season is done.
      </p>
      <Link
        href={`/${season}/standings`}
        className={styles.gateLink}
        style={{
          marginTop: 28,
          alignSelf: 'flex-start',
          display: 'inline-flex',
          alignItems: 'center',
          minHeight: 44,
          padding: '0 20px',
          borderRadius: 4,
          background: CHALK,
          color: '#1F2225',
          fontFamily: FONT_BOARD,
          fontWeight: 900,
          fontSize: 18,
          textTransform: 'uppercase',
          textDecoration: 'none',
        }}
      >
        See standings
      </Link>
    </div>
  </div>
)

// Cards are laid out for a 390x844 phone. The frame (full-screen on mobile, a
// 9:16 card on desktop) scales that stage to fit: s = min(w/390, h/844). The
// stage is rendered at (w/s) x (h/s) logical px, so it is never smaller than
// 390x844 (nothing clips) and never leaves gutters; cards that size
// themselves to 100% just get the extra room.
const LOGICAL_WIDTH = 390
const LOGICAL_HEIGHT = 844

const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect

const Frame = ({
  children,
  hidden,
}: {
  children: ReactNode
  hidden?: boolean
}) => {
  const frameRef = useRef<HTMLDivElement>(null)
  useIsomorphicLayoutEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const apply = () => {
      const w = frame.clientWidth
      const h = frame.clientHeight
      if (!w || !h) return
      const scale = Math.min(w / LOGICAL_WIDTH, h / LOGICAL_HEIGHT)
      frame.style.setProperty('--card-scale', String(scale))
      frame.style.setProperty('--stage-w', `${w / scale}px`)
      frame.style.setProperty('--stage-h', `${h / scale}px`)
    }
    apply()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(apply)
    observer.observe(frame)
    return () => observer.disconnect()
  }, [])
  return (
    <div
      ref={frameRef}
      className={styles.frame}
      // Hidden until the stored team has been looked up, so a returning
      // viewer never sees the picker flash. It is still in the server HTML.
      style={hidden ? { visibility: 'hidden' } : undefined}
      aria-hidden={hidden ? true : undefined}
    >
      <div className={styles.scaled}>{children}</div>
    </div>
  )
}

const Wrapped = ({ data }: Props) => {
  const { season } = data
  const [ready, setReady] = useState(false)
  const [selection, setSelection] = useState<Selection | null>(null)
  const [yourTeamId, setYourTeamId] = useState<number | null>(null)
  const [runKey, setRunKey] = useState(0)
  const [index, setIndex] = useState(0)

  // localStorage is only read after mount so the server and first client
  // render match.
  useEffect(() => {
    try {
      const id = resolveInitialTeam(
        localStorage.getItem(IDENTITY_KEY),
        season,
        data.teams.map((t) => t.team.id)
      )
      setYourTeamId(id)
      setSelection(id)
    } catch {
      // Storage can be blocked; fall through to the team picker.
    } finally {
      setReady(true)
    }
  }, [season, data.teams])

  const team = useMemo(
    () =>
      typeof selection === 'number'
        ? data.teams.find((t) => t.team.id === selection) ?? null
        : null,
    [selection, data.teams]
  )

  const sequence = useMemo(() => {
    if (selection === null) return []
    if (selection === 'league' || !team) return buildLeagueSequence(data)
    return buildSequence(team, data)
  }, [selection, team, data])

  const restart = () => {
    setIndex(0)
    setRunKey((k) => k + 1)
  }

  const choose = (next: Selection) => {
    setSelection(next)
    restart()
  }

  const cards = sequence.map((c) =>
    cardFor(c.kind, {
      team,
      data,
      shoutoutIndex: c.shoutoutIndex,
      onRestart: restart,
    })
  )
  const current = sequence[Math.min(index, sequence.length - 1)]
  const ink = current
    ? cardInk(current.kind, {
        team,
        data,
        shoutoutIndex: current.shoutoutIndex,
      })
    : 'light'

  const fonts = `${board.variable} ${body.variable}`
  const head = (
    <Head>
      <title>{`${season} Wrapped`}</title>
    </Head>
  )

  if (!data.isComplete) {
    return (
      <div className={`${styles.page} ${fonts}`}>
        {head}
        <Frame>
          <Gate season={season} />
        </Frame>
      </div>
    )
  }

  const picking = selection === null

  return (
    <div className={`${styles.page} ${fonts}`}>
      {head}
      <Frame hidden={!ready}>
        {picking ? (
          <TeamPicker data={data} onSelect={choose} yourTeamId={yourTeamId} />
        ) : (
          <StoryPlayer
            key={`${selection}-${runKey}`}
            cards={cards}
            season={season}
            ink={ink}
            index={index}
            onIndexChange={setIndex}
            topBarExtra={
              <button
                type='button'
                className={styles.teamsButton}
                onClick={() => setSelection(null)}
              >
                Teams
              </button>
            }
          />
        )}
      </Frame>

      {!picking && (
        <div className={styles.desktopControls}>
          <div className={styles.navButtons}>
            <button
              type='button'
              className={styles.navButton}
              disabled={index <= 0}
              onClick={() => setIndex(Math.max(index - 1, 0))}
            >
              Previous
            </button>
            <button
              type='button'
              className={styles.navButton}
              disabled={index >= sequence.length - 1}
              onClick={() => setIndex(Math.min(index + 1, sequence.length - 1))}
            >
              Next
            </button>
          </div>
          <div className={styles.chips} role='group' aria-label='Choose a team'>
            <button
              type='button'
              className={styles.chip}
              aria-pressed={selection === 'league'}
              style={{ background: CHALK, color: '#1F2225' }}
              onClick={() => choose('league')}
            >
              Whole league
            </button>
            {data.teams.map((t) => (
              <button
                key={t.team.id}
                type='button'
                className={styles.chip}
                aria-pressed={selection === t.team.id}
                style={{
                  background: t.colors.primary,
                  color:
                    readableInk(t.colors.primary) === 'dark'
                      ? '#1F2225'
                      : CHALK,
                }}
                onClick={() => choose(t.team.id)}
              >
                {t.team.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const season = getSeasonParam(context)
  let data: WrappedData
  try {
    const input = await fetchWrappedInput(season)
    // A season with teams but no results is a real season that has not
    // started; it shows the gate rather than a 404.
    if (input.teams.length === 0) return { notFound: true }
    data = buildWrapped(input)
  } catch (error) {
    console.error(`Failed to build wrapped for season ${season}`, error)
    throw error
  }

  // Only a finished season is final, so only it is cached. Results are not
  // corrected after the fact, so it is cached for a month.
  if (data.isComplete) {
    context.res.setHeader(
      'Cache-Control',
      'public, s-maxage=2592000, stale-while-revalidate=31536000'
    )
  }
  return { props: { data } }
}

export default Wrapped
