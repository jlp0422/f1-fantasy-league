// Fixed pit board palette and font stacks shared by the wrapped components.
// The page (Task 9) sets --font-board and --font-body; the fallbacks keep the
// components legible if it has not.
export const BOARD = '#1F2225'
export const SLOT = '#282C30'
export const CHALK = '#F2F3F5'
export const MUTED = '#B9BEC4'
export const TARMAC = '#2E3135'
export const SCREEN = '#111315'
export const SCREEN_BORDER = '#3A3F45'
export const SELF_ROW = '#3A2A2C'
export const RED_FLAG = '#E10600'
export const YELLOW_FLAG = '#FFD400'
// Marshal yellow is reserved for focus rings.
export const MARSHAL = '#FFCC00'

export const FONT_BOARD =
  "var(--font-board, 'Big Shoulders Display'), 'Arial Narrow', Impact, sans-serif"
export const FONT_BODY =
  "var(--font-body, 'Saira Condensed'), 'Arial Narrow', sans-serif"
