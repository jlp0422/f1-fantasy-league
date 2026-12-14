import type { CSSProperties, ReactNode } from 'react'
import type { TeamColors, TeamWrapped, WrappedData } from '@/helpers/wrapped'
import styles from '@/styles/Wrapped.module.css'
import Livery, { readableInk } from '../Livery'
import type { Ink, LiveryVariant } from '../Livery'
import { BOARD, CHALK, FONT_BOARD, FONT_BODY, SLOT } from '../tokens'

// Props every per-team card takes.
export interface CardProps {
  team: TeamWrapped
  data: WrappedData
  shoutoutIndex?: number
}

// League cards and the outro can be shown without a selected team.
export interface LeagueCardProps {
  team: TeamWrapped | null
  data: WrappedData
  shoutoutIndex?: number
}

// Space for the story player's progress bar and close button.
export const TOP_INSET = 58

// Ink for text sitting directly on a team's livery.
export const inkFor = (colors: Pick<TeamColors, 'primary'>): Ink =>
  readableInk(colors.primary)

// A hairline in the card's ink at 30% opacity.
export const ruleColor = (colors: Pick<TeamColors, 'primary'>): string =>
  inkFor(colors) === 'dark'
    ? 'rgba(31, 34, 37, 0.3)'
    : 'rgba(242, 243, 245, 0.3)'

const SUFFIXES = new Set(['jr', 'jr.', 'sr', 'sr.', 'ii', 'iii'])

export const surname = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean)
  while (
    words.length > 1 &&
    SUFFIXES.has(words[words.length - 1].toLowerCase())
  ) {
    words.pop()
  }
  return words[words.length - 1] ?? name
}

// 1 decimal place, trailing ".0" dropped.
export const fmt = (n: number): string => String(Number(n.toFixed(1)))

export const ordinal = (n: number): string => {
  const mod100 = n % 100
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`
  switch (n % 10) {
    case 1:
      return `${n}st`
    case 2:
      return `${n}nd`
    case 3:
      return `${n}rd`
    default:
      return `${n}th`
  }
}

// What a board shows for a race: the circuit location ("Shanghai"), which
// fits the slot on one line for every season, else the full race name, else
// "Round N". Body copy keeps the full race name.
export const raceLabel = (
  race: { location: string; raceName: string },
  round: number
): string => race.location.trim() || race.raceName.trim() || `Round ${round}`

export const percent = (share: number): number => Math.round(share * 100)

const lightest = (candidates: string[]): string =>
  candidates.find((c) => readableInk(c) === 'dark') ?? CHALK

// A team colour that reads on the dark board, preferring primary (bars, names).
export const onBoard = (
  colors: Pick<TeamColors, 'primary' | 'secondary' | 'tertiary'>
): string => lightest([colors.primary, colors.secondary, colors.tertiary])

// The board accent: the secondary colour, unless it is too dark to read.
export const accentOf = (
  colors: Pick<TeamColors, 'primary' | 'secondary' | 'tertiary'>
): string => lightest([colors.secondary, colors.tertiary, colors.primary])

// Largest font size (up to `max`) at which `text` fits `width` px on a board.
// Big Shoulders is condensed: roughly 0.5em per character in bold caps.
export const fitSize = (text: string, max: number, width = 296): number =>
  Math.max(
    16,
    Math.min(max, Math.floor(width / (Math.max(text.length, 1) * 0.5)))
  )

// Smallest logical size a race name may be set at on a board.
export const RACE_MIN_SIZE = 28
// Text width inside the race slot next to the round number.
export const RACE_WIDTH = 200

// Lines a race label is set on: one if it fits at RACE_MIN_SIZE or larger,
// otherwise "Grand Prix" drops to a second line (or the label splits at the
// space nearest its middle when it has no "Grand Prix" suffix).
export const raceLines = (label: string): string[] => {
  const text = label.trim()
  if (fitSize(text, 46, RACE_WIDTH) >= RACE_MIN_SIZE) return [text]
  const gp = /^(.*\S)\s+(Grand Prix)$/i.exec(text)
  if (gp) return [gp[1], gp[2]]
  const spaces = [...text.matchAll(/\s/g)].map((m) => m.index ?? 0)
  if (spaces.length === 0) return [text]
  const mid = text.length / 2
  const at = spaces.reduce((a, b) =>
    Math.abs(b - mid) < Math.abs(a - mid) ? b : a
  )
  return [text.slice(0, at), text.slice(at + 1)]
}

// The pit board slot next to the round number, holding the race label.
export function RaceSlot({ label }: { label: string }) {
  const lines = raceLines(label)
  const widest = lines.reduce((a, b) => (b.length > a.length ? b : a), '')
  return (
    <Slot
      size={fitSize(widest, lines.length > 1 ? 40 : 46, RACE_WIDTH)}
      weight={700}
      lineHeight={lines.length > 1 ? 1.05 : 1}
      padding='8px 14px 4px'
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
      }}
    >
      {lines.map((line) => (
        <span key={line}>{line}</span>
      ))}
    </Slot>
  )
}

interface ShellProps {
  colors: TeamColors
  variant: LiveryVariant
  children: ReactNode
}

// Livery background, ink and top inset shared by the livery cards.
export function CardShell({ colors, variant, children }: ShellProps) {
  return (
    <Livery
      colors={colors}
      variant={variant}
      ink={inkFor(colors)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        paddingTop: TOP_INSET,
      }}
    >
      {children}
    </Livery>
  )
}

interface TextPanelProps {
  children: ReactNode
  as?: 'div' | 'p' | 'h1' | 'h2' | 'span'
  style?: CSSProperties
}

// A soft dark panel for text that sits directly on the livery stripes. The
// text inside is always chalk, whatever the livery ink is.
export function TextPanel({
  children,
  as: Tag = 'div',
  style,
}: TextPanelProps) {
  return (
    <Tag className={styles.textPanel} style={style}>
      {children}
    </Tag>
  )
}

export function Heading({ children }: { children: ReactNode }) {
  return (
    <TextPanel
      as='p'
      style={{
        margin: '20px 20px 0',
        fontSize: 22,
        fontWeight: 600,
        lineHeight: 1.2,
      }}
    >
      {children}
    </TextPanel>
  )
}

// Copy lines under the graphics: ~25% bigger than the old 19px so they read
// on a phone once the stage is scaled down.
export const COPY_SIZE = 24

// The one-line fact under a card. Rendered only when there is copy.
export function Fact({
  children,
  style,
}: {
  children?: string | null
  style?: CSSProperties
}) {
  if (!children) return null
  return (
    <TextPanel
      as='p'
      style={{
        margin: '16px 20px 0',
        fontSize: COPY_SIZE,
        lineHeight: 1.25,
        maxWidth: 350,
        ...style,
      }}
    >
      {children}
    </TextPanel>
  )
}

interface BoardProps {
  children: ReactNode
  margin?: string
  animate?: boolean
  flat?: boolean
  style?: CSSProperties
}

export function Board({
  children,
  margin = '18px 20px 0',
  animate = true,
  flat = false,
  style,
}: BoardProps) {
  return (
    <div
      className={animate ? `${styles.board} ${styles.boardSettle}` : undefined}
      style={{
        margin,
        background: BOARD,
        borderRadius: 6,
        padding: 10,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        boxShadow: flat ? 'none' : '0 18px 0 -8px rgba(31, 34, 37, 0.35)',
        ...style,
      }}
    >
      {children}
    </div>
  )
}

interface SlotProps {
  children: ReactNode
  size: number
  weight?: 700 | 900
  color?: string
  lineHeight?: number
  padding?: string
  style?: CSSProperties
}

// A pit board slot. Text is written on the board, so it is upper case.
export function Slot({
  children,
  size,
  weight = 900,
  color = CHALK,
  lineHeight = 1,
  padding = '6px 14px 2px',
  style,
}: SlotProps) {
  return (
    <div
      style={{
        background: SLOT,
        borderRadius: 3,
        padding,
        fontFamily: FONT_BOARD,
        fontWeight: weight,
        fontSize: size,
        lineHeight,
        color,
        textTransform: 'uppercase',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        ...style,
      }}
    >
      {children}
    </div>
  )
}

// Small muted label above a board value.
export const labelStyle: CSSProperties = {
  display: 'block',
  fontFamily: FONT_BODY,
  fontSize: 15,
  color: '#B9BEC4',
}
