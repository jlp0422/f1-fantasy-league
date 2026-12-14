import type { CSSProperties } from 'react'
import { BOARD, CHALK } from '../tokens'

interface Props {
  // Band height in px; each check is size/2 wide so the band is two rows.
  size?: number
  // Start the pattern on the dark check instead of the light one.
  invert?: boolean
  className?: string
  style?: CSSProperties
}

export default function Chequer({
  size = 24,
  invert = false,
  className,
  style,
}: Props) {
  const [a, b] = invert ? [BOARD, CHALK] : [CHALK, BOARD]
  return (
    <div
      aria-hidden='true'
      className={className}
      style={{
        height: size,
        background: `repeating-conic-gradient(${a} 0 25%, ${b} 0 50%) 0 0 / ${size}px ${size}px`,
        ...style,
      }}
    />
  )
}
