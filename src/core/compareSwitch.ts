export interface ComparisonOption<T extends string = string> {
  label: string
  value: T
}

export interface ComparisonGeometryOptions {
  /** Default width (rem) for short option labels. */
  baseWidthRem?: number
  /** Width (rem) for option labels longer than `wideThreshold`. */
  wideWidthRem?: number
  /** Label length above which `wideWidthRem` is used. */
  wideThreshold?: number
  /** Exposed peek width (rem) of the adjacent option while collapsed. */
  peekRem?: number
  /** Total horizontal border + padding width (px) around the track. */
  chromePx?: number
}

export interface ComparisonGeometry {
  activeIndex: number
  isLast: boolean
  peekSide: 'left' | 'right'
  optionWidthsRem: number[]
  collapsedRem: number
  totalRem: number
  cssVars: {
    '--lk-compare-collapsed': string
    '--lk-compare-expanded': string
    '--lk-compare-track': string
    '--lk-compare-shift': string
  }
}

export interface ResolveComparisonClickInput<T extends string = string> {
  options: readonly ComparisonOption<T>[]
  currentValue: T
  clickedValue?: string | null
  isHoverExpanded: boolean
}

const DEFAULT_BASE_WIDTH_REM = 3.9
const DEFAULT_WIDE_WIDTH_REM = 4.5
const DEFAULT_WIDE_THRESHOLD = 3
const DEFAULT_PEEK_REM = 2.1
const DEFAULT_CHROME_PX = 6

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

function formatRem(value: number): string {
  return `${round2(value)}rem`
}

const CJK_OR_WIDE_RE = /[\u3000-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/

function labelWidthUnits(label: string): number {
  let units = 0
  for (const ch of label) {
    units += CJK_OR_WIDE_RE.test(ch) ? 1 : 0.52
  }
  return units
}

/** Estimates a single comparison switch option width in rem from its label length. */
export function estimateComparisonOptionWidthRem(
  option: ComparisonOption<string>,
  config: ComparisonGeometryOptions = {},
): number {
  const baseWidthRem = config.baseWidthRem ?? DEFAULT_BASE_WIDTH_REM
  const wideWidthRem = config.wideWidthRem ?? DEFAULT_WIDE_WIDTH_REM
  const wideThreshold = config.wideThreshold ?? DEFAULT_WIDE_THRESHOLD
  const units = labelWidthUnits(option.label)
  if (units <= wideThreshold) return baseWidthRem
  const wideCeiling = wideThreshold + 1.6
  if (units <= wideCeiling) return wideWidthRem
  return round2(wideWidthRem + (units - wideCeiling) * 0.85)
}

/**
 * Computes collapsed/expanded width, track width, and horizontal shift CSS variables
 * for a sliding comparison switch. Collapsing keeps the active option visible with an
 * adjacent option peeking on the right (or left when the last option is active).
 */
export function computeComparisonGeometry<T extends string>(
  options: readonly ComparisonOption<T>[],
  modelValue: T,
  config: ComparisonGeometryOptions = {},
): ComparisonGeometry {
  if (options.length === 0) {
    return {
      activeIndex: 0,
      isLast: false,
      peekSide: 'right',
      optionWidthsRem: [],
      collapsedRem: 0,
      totalRem: 0,
      cssVars: {
        '--lk-compare-collapsed': '0rem',
        '--lk-compare-expanded': '0rem',
        '--lk-compare-track': '0rem',
        '--lk-compare-shift': '0rem',
      },
    }
  }

  const peekRem = config.peekRem ?? DEFAULT_PEEK_REM
  const chromePx = config.chromePx ?? DEFAULT_CHROME_PX
  const optionWidthsRem = options.map((option) => estimateComparisonOptionWidthRem(option, config))
  const totalRem = round2(optionWidthsRem.reduce((sum, width) => sum + width, 0))

  if (options.length === 1) {
    const exactWidth = `calc(${formatRem(totalRem)} + ${chromePx}px)`
    return {
      activeIndex: 0,
      isLast: true,
      peekSide: 'right',
      optionWidthsRem,
      collapsedRem: totalRem,
      totalRem,
      cssVars: {
        '--lk-compare-collapsed': exactWidth,
        '--lk-compare-expanded': exactWidth,
        '--lk-compare-track': formatRem(totalRem),
        '--lk-compare-shift': '0rem',
      },
    }
  }

  const activeIndex = Math.max(0, options.findIndex((option) => option.value === modelValue))
  const isLast = activeIndex === options.length - 1
  const peekSide: 'left' | 'right' = isLast ? 'left' : 'right'
  const startRem = round2(optionWidthsRem.slice(0, activeIndex).reduce((sum, width) => sum + width, 0))
  const activeWidthRem = optionWidthsRem[activeIndex] ?? DEFAULT_BASE_WIDTH_REM
  const collapsedRem = round2(activeWidthRem + peekRem)

  const shift = isLast
    ? `calc(${formatRem(peekRem)} - ${chromePx}px - ${formatRem(startRem)})`
    : (startRem === 0 ? '0rem' : `-${formatRem(startRem)}`)

  return {
    activeIndex,
    isLast,
    peekSide,
    optionWidthsRem,
    collapsedRem,
    totalRem,
    cssVars: {
      '--lk-compare-collapsed': formatRem(collapsedRem),
      '--lk-compare-expanded': `calc(${formatRem(totalRem)} + ${chromePx}px)`,
      '--lk-compare-track': formatRem(totalRem),
      '--lk-compare-shift': shift,
    },
  }
}

/** Cycles to the next option value, wrapping from the last option back to the first. */
export function nextComparisonValue<T extends string>(
  options: readonly ComparisonOption<T>[],
  currentValue: T,
): T {
  if (options.length === 0) return currentValue
  const index = options.findIndex((option) => option.value === currentValue)
  if (index === -1) return options[0]!.value
  return options[(index + 1) % options.length]!.value
}

/**
 * Resolves a click interaction: when pointer-hover expanded, picks the clicked option
 * directly (keeping the current value if re-clicked); otherwise (touch or keyboard)
 * cycles to the next option.
 */
export function resolveComparisonClick<T extends string>(
  input: ResolveComparisonClickInput<T>,
): T {
  const { options, currentValue, clickedValue, isHoverExpanded } = input
  if (options.length === 0) return currentValue
  if (isHoverExpanded && clickedValue != null) {
    const matched = options.find((option) => option.value === clickedValue)
    if (matched) return matched.value
  }
  return nextComparisonValue(options, currentValue)
}

/** SSR-safe check for whether the switch is expanded via a hover-capable pointer. */
export function isElementHoverExpanded(
  el?: { matches?: (selector: string) => boolean } | null,
  win?: { matchMedia?: (query: string) => { matches: boolean } } | null,
): boolean {
  const targetWindow = win === undefined
    ? (typeof window === 'undefined' ? null : window)
    : win
  if (!targetWindow?.matchMedia || !el?.matches) return false
  try {
    return Boolean(targetWindow.matchMedia('(hover: hover)').matches && el.matches(':hover'))
  } catch {
    return false
  }
}
