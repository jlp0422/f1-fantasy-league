import type { CSSProperties, ReactNode } from 'react'
import hexRgb from 'hex-rgb'
import type { TeamColors } from '@/helpers/wrapped'
import { CHALK, FONT_BODY, BOARD } from './tokens'

export type LiveryVariant = 0 | 1 | 2 | 3

// 'dark' means dark ink on a light background; 'light' the reverse.
export type Ink = 'dark' | 'light'

const channel = (value: number): number => {
  const c = value / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

export const relativeLuminance = (hex: string): number => {
  const { red, green, blue } = hexRgb(hex)
  return (
    0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue)
  )
}

// Picks black or white ink, whichever has the higher WCAG contrast ratio
// against the colour (a luminance crossover of about 0.179).
export const readableInk = (hex: string): Ink => {
  try {
    const lum = relativeLuminance(hex)
    const againstBlack = (lum + 0.05) / 0.05
    const againstWhite = 1.05 / (lum + 0.05)
    return againstBlack >= againstWhite ? 'dark' : 'light'
  } catch {
    // Not a hex colour we can parse: fall back to light ink.
    return 'light'
  }
}

type StripeColors = Pick<
  TeamColors,
  'primary' | 'secondary' | 'tertiary' | 'numberBackground'
>

// Angles and band positions are taken from the Main, Finish, Weekend and Draft
// artboards. Each variant rotates which colour fills the big field.
export const liveryBackground = (
  c: StripeColors,
  variant: LiveryVariant
): string => {
  switch (variant) {
    case 0:
      return `linear-gradient(118deg, ${c.primary} 0 56%, ${c.tertiary} 56% 64%, ${c.secondary} 64% 71%, ${c.numberBackground} 71% 100%)`
    case 1:
      return `linear-gradient(162deg, ${c.primary} 0 74%, ${c.tertiary} 74% 79%, ${c.secondary} 79% 83%, ${c.numberBackground} 83% 100%)`
    case 2:
      return `linear-gradient(28deg, ${c.numberBackground} 0 16%, ${c.secondary} 16% 22%, ${c.primary} 22% 30%, ${c.tertiary} 30% 100%)`
    case 3:
      return `linear-gradient(200deg, ${c.secondary} 0 70%, ${c.tertiary} 70% 76%, ${c.primary} 76% 84%, ${c.numberBackground} 84% 100%)`
  }
}

interface Props {
  colors: StripeColors
  variant: LiveryVariant
  // Text colour for the card body. Defaults to the board colour.
  ink?: Ink
  className?: string
  style?: CSSProperties
  children?: ReactNode
}

export default function Livery({
  colors,
  variant,
  ink = 'dark',
  className,
  style,
  children,
}: Props) {
  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        boxSizing: 'border-box',
        background: liveryBackground(colors, variant),
        fontFamily: FONT_BODY,
        color: ink === 'dark' ? BOARD : CHALK,
        ...style,
      }}
    >
      {children}
    </div>
  )
}
