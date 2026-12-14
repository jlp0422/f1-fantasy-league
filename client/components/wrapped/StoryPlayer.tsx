import { useEffect, useReducer, useRef } from 'react'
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

export const SWIPE_THRESHOLD_PX = 40
const TAP_SLOP_PX = 10
const BACK_ZONE = 0.3
const INTERACTIVE = 'a, button, input, select, textarea, [role="button"]'
const OWN_ARROWS = 'input, select, textarea, [role="radio"], [role="slider"]'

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
    { index: 0, direction: 'forward' }
  )
  const { index, direction } = state

  const gesture = useRef<{
    x: number
    y: number
    interactive: boolean
  } | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)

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

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || e.button !== 0) return
    const interactive = !!(e.target as Element).closest(INTERACTIVE)
    gesture.current = { x: e.clientX, y: e.clientY, interactive }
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
    gesture.current = null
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
        <div ref={cardRef} className={styles.card} aria-live='polite'>
          <div
            key={current}
            className={`${styles.cardInner} ${
              direction === 'forward' ? styles.sweepForward : styles.sweepBack
            }`}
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
          {cards.map((_, i) => (
            <div
              key={i}
              className={styles.segment}
              style={{ background: track }}
              aria-current={i === current ? 'step' : undefined}
            >
              {i <= current && (
                <div
                  className={styles.segmentFill}
                  style={{
                    background: inkColor,
                    opacity: i === current ? 1 : 0.65,
                  }}
                />
              )}
            </div>
          ))}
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
