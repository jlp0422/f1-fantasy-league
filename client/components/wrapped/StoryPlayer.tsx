import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import Link from 'next/link'
import { storyReducer } from '@/helpers/wrapped/story'
import type { StoryState } from '@/helpers/wrapped/story'
import styles from '@/styles/Wrapped.module.css'
import { BOARD, CHALK } from './tokens'

interface Props {
  cards: ReactNode[]
  season: string
  ink: 'dark' | 'light'
  onIndexChange?: (index: number) => void
  // Optional external control: when this changes the player jumps to it.
  index?: number
  // Optional extra control in the top bar, next to close (e.g. "Teams").
  topBarExtra?: ReactNode
}

export const CARD_DURATION_MS = 7000
export const SWIPE_THRESHOLD_PX = 40
const TAP_SLOP_PX = 10
const BACK_ZONE = 0.3
const INTERACTIVE = 'a, button, input, select, textarea, [role="button"]'
const OWN_ARROWS = 'input, select, textarea, [role="radio"], [role="slider"]'

const usePrefersReducedMotion = (): boolean => {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(query.matches)
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])
  return reduced
}

export default function StoryPlayer({
  cards,
  season,
  ink,
  onIndexChange,
  index: requestedIndex,
  topBarExtra,
}: Props) {
  const total = cards.length
  const [state, dispatch] = useReducer(
    (s: StoryState, a: Parameters<typeof storyReducer>[1]) =>
      storyReducer(s, a, total),
    { index: 0, paused: false }
  )
  const { index, paused } = state
  const reduced = usePrefersReducedMotion()
  const isLast = index >= total - 1
  const autoplay = !reduced && !isLast

  // Two things can hold the story still: a finger down, and focus in the card.
  const held = useRef(false)
  const focused = useRef(false)
  const gesture = useRef<{
    x: number
    y: number
    interactive: boolean
  } | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)

  const syncPause = useCallback(() => {
    dispatch({ type: held.current || focused.current ? 'pause' : 'resume' })
  }, [])

  // Auto-advance. The remaining time survives pauses and resets per card.
  const remaining = useRef(CARD_DURATION_MS)
  useEffect(() => {
    remaining.current = CARD_DURATION_MS
    focused.current = false
  }, [index])
  useEffect(() => {
    if (!autoplay || paused) return
    const startedAt = Date.now()
    const timer = window.setTimeout(
      () => dispatch({ type: 'next' }),
      remaining.current
    )
    return () => {
      window.clearTimeout(timer)
      remaining.current = Math.max(
        0,
        remaining.current - (Date.now() - startedAt)
      )
    }
  }, [autoplay, paused, index])

  useEffect(() => {
    if (requestedIndex !== undefined) {
      dispatch({ type: 'goto', index: requestedIndex })
    }
  }, [requestedIndex])

  const onIndexChangeRef = useRef(onIndexChange)
  useEffect(() => {
    onIndexChangeRef.current = onIndexChange
  })
  const lastIndex = useRef(index)
  useEffect(() => {
    if (lastIndex.current === index) return
    lastIndex.current = index
    onIndexChangeRef.current?.(index)
  }, [index])

  // A card that had focus may have unmounted without a blur.
  useEffect(() => {
    if (!held.current) dispatch({ type: 'resume' })
  }, [index])

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || e.button !== 0) return
    const interactive = !!(e.target as Element).closest(INTERACTIVE)
    held.current = true
    gesture.current = { x: e.clientX, y: e.clientY, interactive }
    syncPause()
    // Capture keeps pointerup coming to us if the finger leaves the stage.
    // Skipped on links and buttons, where capture would retarget their click.
    if (!interactive) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // The pointer is already gone; lostpointercapture/cancel will release.
      }
    }
  }

  const release = () => {
    held.current = false
    gesture.current = null
    syncPause()
  }

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || e.button !== 0) return
    const start = gesture.current
    release()
    if (!start) return
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    if (Math.abs(dx) >= SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy)) {
      dispatch({ type: dx < 0 ? 'next' : 'prev' })
      return
    }
    if (Math.abs(dx) > TAP_SLOP_PX || Math.abs(dy) > TAP_SLOP_PX) return
    if (start.interactive) return
    const rect = e.currentTarget.getBoundingClientRect()
    const fraction = (e.clientX - rect.left) / rect.width
    dispatch({ type: fraction < BACK_ZONE ? 'prev' : 'next' })
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    const target = e.target as Element
    if (target !== e.currentTarget && target.closest(OWN_ARROWS)) return
    e.preventDefault()
    // The card is about to unmount; keep focus from dropping to the body.
    if (cardRef.current?.contains(target)) e.currentTarget.focus()
    dispatch({ type: e.key === 'ArrowRight' ? 'next' : 'prev' })
  }

  const inkColor = ink === 'dark' ? BOARD : CHALK
  const track = ink === 'dark' ? 'rgba(31,34,37,0.25)' : 'rgba(242,243,245,0.3)'
  const current = Math.min(index, Math.max(total - 1, 0))

  return (
    <div
      className={styles.player}
      tabIndex={0}
      role='group'
      aria-roledescription='carousel'
      aria-label={`${season} season wrapped`}
      onKeyDown={onKeyDown}
    >
      <div
        className={styles.stage}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={release}
        onLostPointerCapture={release}
      >
        <div
          ref={cardRef}
          className={styles.card}
          aria-live='polite'
          onFocus={() => {
            focused.current = true
            syncPause()
          }}
          onBlur={() => {
            focused.current = false
            syncPause()
          }}
        >
          <div
            key={current}
            className={`${styles.cardInner} ${styles.stripeSweep}`}
          >
            {cards[current]}
          </div>
        </div>
      </div>

      <div className={styles.topBar} style={{ color: inkColor }}>
        <div
          className={styles.segments}
          role='progressbar'
          aria-label='Story progress'
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={current + 1}
        >
          {cards.map((_, i) => {
            const done = i < current || (i === current && !autoplay)
            const running = i === current && autoplay
            return (
              <div
                key={i}
                className={styles.segment}
                style={{ background: track }}
              >
                {(done || running) && (
                  <div
                    key={running ? `run-${current}` : 'done'}
                    className={`${styles.segmentFill} ${
                      running ? styles.segmentFillActive : ''
                    }`}
                    style={{
                      background: inkColor,
                      animationDuration: `${CARD_DURATION_MS}ms`,
                      animationPlayState: paused ? 'paused' : 'running',
                    }}
                  />
                )}
              </div>
            )
          })}
        </div>
        {topBarExtra}
        <Link
          href={`/${season}/standings`}
          className={styles.close}
          aria-label='Close wrapped'
        >
          <svg
            width='20'
            height='20'
            viewBox='0 0 20 20'
            fill='none'
            stroke='currentColor'
            strokeWidth='2.4'
            strokeLinecap='round'
            aria-hidden='true'
          >
            <path d='M4 4l12 12M16 4L4 16' />
          </svg>
        </Link>
      </div>
    </div>
  )
}
