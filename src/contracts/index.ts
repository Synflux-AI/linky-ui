import type { UiLintRuleId } from '../core/lint.js'

export type UiContractCategory = 'control' | 'chart'

export type UiContractId =
  | 'tabs'
  | 'segmented'
  | 'time-range-segmented'
  | 'comparison-switch'
  | 'date-range-popover'
  | 'range-page-header'
  | 'active-filter-bar'
  | 'stat-card'
  | 'info-tip'
  | 'refresh-button'
  | 'last-updated'
  | 'async-overlay-dialog-drawer'
  | 'select'
  | 'row-actions-menu'
  | 'bubble-quadrant'
  | 'stacked-bar'
  | 'availability-bars'
  | 'latency-waterfall'
  | 'timeline-strip'
  | 'sparkline'

export interface UiContract {
  readonly id: UiContractId
  readonly category: UiContractCategory
  readonly title: string
  readonly cssPrimitives: readonly string[]
  readonly coreModules: readonly string[]
  readonly vueComponent: string | readonly string[]
  readonly invariants: readonly string[]
  readonly redlineRules: readonly UiLintRuleId[]
  readonly docPath: string
}

/** Machine-verified registry of Agent-Native assembly contracts for @linky/ui v0.5.0. */
export const LINKY_UI_CONTRACTS: readonly UiContract[] = [
  {
    id: 'tabs',
    category: 'control',
    title: 'Underline Tabs',
    cssPrimitives: ['.lk-tabs', '.lk-tabs__divider', '.lk-tabs__after', '.lk-tabs__item', '.lk-tabs__count'],
    coreModules: ['@linky/ui/core/lint'],
    vueComponent: 'LkTabs',
    invariants: [
      'Container uses role="tablist"; items use role="tab", aria-selected, and roving tabindex.',
      'ArrowLeft/ArrowRight/Home/End skip disabled items and wrap focus and selection.',
      'dividerBefore is skipped at index 0; mobile horizontal scroll keeps overflow-y hidden.',
    ],
    redlineRules: ['no-emoji', 'no-pure-black', 'no-gradient-glow', 'no-brand-hex-leak'],
    docPath: 'contracts/controls.md',
  },
  {
    id: 'segmented',
    category: 'control',
    title: 'Segmented Control',
    cssPrimitives: [
      '.lk-segmented',
      '.lk-segmented__divider',
      '.lk-segmented__item',
      '.lk-segmented--plain',
      '.lk-segmented--mobile-fill',
    ],
    coreModules: ['@linky/ui/core/lint'],
    vueComponent: 'LkSegmented',
    invariants: [
      'Default role="group" with aria-pressed; asTabs uses role="tablist", aria-selected, and roving tabindex.',
      '32px track with 2px padding and 28px items; active pill uses light surface and subtle shadow.',
      'on* keys in option attrs are stripped before binding; mobileFill fills narrow screens with ellipsis.',
    ],
    redlineRules: ['no-emoji', 'no-pure-black', 'no-gradient-glow', 'no-brand-hex-leak'],
    docPath: 'contracts/controls.md',
  },
  {
    id: 'time-range-segmented',
    category: 'control',
    title: 'Time Range Segmented Control',
    cssPrimitives: ['.lk-segmented', '.lk-segmented__item', '.lk-segmented--mobile-fill', '.lk-time-range'],
    coreModules: ['@linky/ui/core/time', '@linky/ui/core/time-range'],
    vueComponent: 'LkTimeRangeSegmented',
    invariants: [
      'Inherits segmented ARIA and keyboard behavior with default aria-label for time range selection.',
      'Presets resolve strictly in Asia/Shanghai (+08:00) via @linky/ui/core/time-range.',
      'Uses compact responsive horizontal padding below 640px.',
    ],
    redlineRules: ['no-emoji', 'no-pure-black', 'no-gradient-glow', 'no-brand-hex-leak'],
    docPath: 'contracts/controls.md',
  },
  {
    id: 'comparison-switch',
    category: 'control',
    title: 'Sliding Comparison Switch',
    cssPrimitives: [
      '.lk-compare-switch',
      '.lk-compare-switch__viewport',
      '.lk-compare-switch__viewport--peek-right',
      '.lk-compare-switch__viewport--peek-left',
      '.lk-compare-switch__track',
      '.lk-compare-switch__option',
      '.lk-compare-switch__option--before',
      '.lk-compare-switch__option--after',
    ],
    coreModules: ['@linky/ui/core/compare-switch'],
    vueComponent: 'LkComparisonSwitch',
    invariants: [
      'Track widths and shift CSS vars come from computeComparisonGeometry.',
      'Hover expansion is gated under @media (hover: hover); focus-visible stays outside.',
      'Non-hover clicks cycle options; hover-expanded clicks select the clicked option directly.',
    ],
    redlineRules: ['no-emoji', 'no-pure-black', 'no-gradient-glow', 'no-brand-hex-leak'],
    docPath: 'contracts/controls.md',
  },
  {
    id: 'date-range-popover',
    category: 'control',
    title: 'UTC+8 Date Range Popover',
    cssPrimitives: [
      '.lk-date-range-host',
      '.lk-date-range__trigger',
      '.lk-date-range__panel',
      '.lk-date-range__header',
      '.lk-date-range__slots',
      '.lk-date-range__presets',
      '.lk-date-range__grid',
      '.lk-date-range__cell',
      '.lk-date-range__summary',
      '.lk-date-range__summary--err',
      '.lk-date-range__footer',
    ],
    coreModules: [
      '@linky/ui/core/time',
      '@linky/ui/core/calendar',
      '@linky/ui/core/time-range',
      '@linky/ui/core/position',
      '@linky/ui/core/overlay',
    ],
    vueComponent: 'LkDateRangePopover',
    invariants: [
      'Calendar grid uses role="group" with Monday-first two-click range selection in UTC+8.',
      'Validation locks Apply and exposes role="alert" summary on invalid or out-of-bound ranges.',
      'Escape closes only the popover inside dialogs/drawers and restores trigger focus.',
    ],
    redlineRules: ['no-emoji', 'no-pure-black', 'no-single-side-accent-border', 'no-gradient-glow', 'no-brand-hex-leak'],
    docPath: 'contracts/controls.md',
  },
  {
    id: 'range-page-header',
    category: 'control',
    title: 'Range Page Header',
    cssPrimitives: [
      '.lk-range-header',
      '.lk-range-header__heading',
      '.lk-range-header__title-row',
      '.lk-range-header__title',
      '.lk-range-header__tz',
      '.lk-range-header__subtitle',
      '.lk-range-header__controls',
    ],
    coreModules: ['@linky/ui/core/time-range'],
    vueComponent: 'LkRangePageHeader',
    invariants: [
      'Semantic header with configurable headingTag (h1 default).',
      'Right-aligned control strip matches --lk-control-h and wraps cleanly on narrow viewports.',
      'Optional timezone label sits inline beside the heading.',
    ],
    redlineRules: ['no-emoji', 'no-pure-black', 'no-gradient-glow', 'no-brand-hex-leak'],
    docPath: 'contracts/controls.md',
  },
  {
    id: 'active-filter-bar',
    category: 'control',
    title: 'Active Filter Bar',
    cssPrimitives: [
      '.lk-filter-bar',
      '.lk-filter-bar__prefix',
      '.lk-filter-bar__chip',
      '.lk-filter-bar__chip--brand',
      '.lk-filter-bar__chip--danger',
      '.lk-filter-bar__chip-label',
      '.lk-filter-bar__chip-value',
      '.lk-filter-bar__chip-remove',
      '.lk-filter-bar__clear',
      '.lk-filter-bar__footnote',
    ],
    coreModules: ['@linky/ui/core/lint'],
    vueComponent: 'LkActiveFilterBar',
    invariants: [
      'Renders nothing when items is empty.',
      'Flat rectangular chips with uniform 1px border and zero status dot circles.',
      'Negated filters use danger tone and every remove button exposes an accessible aria-label.',
    ],
    redlineRules: ['no-emoji', 'no-status-dot-pill', 'no-pure-black', 'no-gradient-glow', 'no-brand-hex-leak'],
    docPath: 'contracts/controls.md',
  },
  {
    id: 'stat-card',
    category: 'control',
    title: 'Compact KPI Stat Card',
    cssPrimitives: [
      '.lk-stat-card',
      '.lk-stat-card--dense',
      '.lk-stat-card--embedded',
      '.lk-stat-card__header',
      '.lk-stat-card__label',
      '.lk-stat-card__value-row',
      '.lk-stat-card__value',
      '.lk-stat-card__value--md',
      '.lk-stat-card__delta',
      '.lk-stat-card__subtext',
      '.lk-stat-card__tone--neutral',
      '.lk-stat-card__tone--ok',
      '.lk-stat-card__tone--warn',
      '.lk-stat-card__tone--err',
    ],
    coreModules: ['@linky/ui/core/fmt'],
    vueComponent: 'LkStatCard',
    invariants: [
      'Values and deltas render with tabular-nums.',
      'Uniform 1px 4-side border on standalone cards; zero thick single-side accent borders.',
      'Supports dense and embedded layouts plus header tooltip and action slots.',
    ],
    redlineRules: ['no-emoji', 'no-pure-black', 'no-single-side-accent-border', 'no-gradient-glow', 'no-brand-hex-leak'],
    docPath: 'contracts/controls.md',
  },
  {
    id: 'info-tip',
    category: 'control',
    title: 'Accessible Info Tip',
    cssPrimitives: ['.lk-info-tip', '.lk-info-tip__trigger', '.lk-info-tip__panel', '.lk-info-tip__list', '.lk-info-tip__text'],
    coreModules: ['@linky/ui/core/position', '@linky/ui/core/overlay'],
    vueComponent: 'LkInfoTip',
    invariants: [
      'Trigger renders as span[role="button"] so placement inside <label> stays valid.',
      'Internal scroll inside panel does not reposition or close the tip.',
      'Escape isolates from enclosing overlays and restores trigger focus; new overlay auto-dismisses.',
    ],
    redlineRules: ['no-emoji', 'no-pure-black', 'no-gradient-glow', 'no-brand-hex-leak'],
    docPath: 'contracts/controls.md',
  },
  {
    id: 'refresh-button',
    category: 'control',
    title: 'Rectangular Refresh Button',
    cssPrimitives: ['.lk-btn', '.lk-btn--sm', '.lk-btn--icon', '.lk-refresh-btn', '.lk-icon--spin'],
    coreModules: ['@linky/ui/core/lint'],
    vueComponent: 'LkRefreshButton',
    invariants: [
      'Uses rectangular --lk-radius-control (6px); never rounded-full or pill shape.',
      'Sets disabled and aria-busy="true" with spinning inline SVG while busy and blocks duplicate clicks.',
      'Preserves accessible aria-label in iconOnly mode and guards unmount state updates.',
    ],
    redlineRules: ['no-rounded-full-refresh', 'no-emoji', 'no-pure-black', 'no-brand-hex-leak'],
    docPath: 'contracts/controls.md',
  },
  {
    id: 'last-updated',
    category: 'control',
    title: 'Last Updated Timestamp',
    cssPrimitives: ['.lk-last-updated', '.lk-last-updated__label', '.lk-last-updated__value', '.lk-last-updated__empty', '.lk-refresh-btn'],
    coreModules: ['@linky/ui/core/time'],
    vueComponent: 'LkLastUpdated',
    invariants: [
      'Formats timestamps in Asia/Shanghai (+08:00) with tabular-nums and full timestamp title.',
      'Renders explicit emptyText for null or invalid values.',
      'Optional embedded refresh uses rectangular LkRefreshButton.',
    ],
    redlineRules: ['no-rounded-full-refresh', 'no-emoji', 'no-pure-black', 'no-brand-hex-leak'],
    docPath: 'contracts/controls.md',
  },
  {
    id: 'async-overlay-dialog-drawer',
    category: 'control',
    title: 'Async Overlay Dialog & Drawer',
    cssPrimitives: [
      '.lk-backdrop',
      '.lk-dialog',
      '.lk-dialog__header',
      '.lk-dialog__title',
      '.lk-dialog__body',
      '.lk-dialog__footer',
      '.lk-drawer',
      '.lk-drawer--form',
      '.lk-drawer--detail',
      '.lk-drawer--wide',
      '.lk-drawer--mobile-full',
      '.lk-drawer__header',
      '.lk-drawer__title',
      '.lk-drawer__body',
      '.lk-drawer__footer',
      '.lk-drawer-backdrop',
      '.lk-overlay-close',
      '.lk-confirm__message',
    ],
    coreModules: ['@linky/ui/core/overlay'],
    vueComponent: ['LkDialog', 'LkConfirmDialog', 'LkDrawer'],
    invariants: [
      'Stack-ordered pushOverlay/popOverlay/isTopOverlay with ref-counted body scroll lock.',
      'Only topmost overlay handles Escape; IME composition and >10px backdrop drags are ignored.',
      'busy/loading locks backdrop, Escape, and close button; unmount restores scroll lock and opener focus.',
    ],
    redlineRules: ['no-emoji', 'no-pure-black', 'no-single-side-accent-border', 'no-gradient-glow', 'no-brand-hex-leak'],
    docPath: 'contracts/controls.md',
  },
  {
    id: 'select',
    category: 'control',
    title: 'Teleported Combobox Select',
    cssPrimitives: [
      '.lk-select-host',
      '.lk-select-host--block',
      '.lk-select',
      '.lk-select--sm',
      '.lk-select__label',
      '.lk-select__placeholder',
      '.lk-select__caret',
      '.lk-popover',
      '.lk-option',
      '.lk-option__label',
      '.lk-option--active',
      '.lk-option--selected',
      '.lk-option--disabled',
    ],
    coreModules: ['@linky/ui/core/position', '@linky/ui/core/overlay'],
    vueComponent: 'LkSelect',
    invariants: [
      'Single-root .lk-select-host places class/style on wrapper and id/aria/data attrs on combobox button.',
      'Keyboard navigation skips disabled options; Escape isolates inside overlays and ignores IME.',
      'Internal scroll is ignored; in-place options mutation clamps active index and clears stale activedescendant.',
    ],
    redlineRules: ['no-emoji', 'no-pure-black', 'no-gradient-glow', 'no-brand-hex-leak'],
    docPath: 'contracts/controls.md',
  },
  {
    id: 'row-actions-menu',
    category: 'control',
    title: 'Row Overflow Actions Menu',
    cssPrimitives: [
      '.lk-row-actions-host',
      '.lk-popover',
      '.lk-menu',
      '.lk-menu__item',
      '.lk-menu__item--active',
      '.lk-menu__item--danger',
      '.lk-menu__divider',
    ],
    coreModules: ['@linky/ui/core/position', '@linky/ui/core/overlay'],
    vueComponent: 'LkRowActionsMenu',
    invariants: [
      'Single-root .lk-row-actions-host splits class/style onto wrapper and remaining attrs onto trigger.',
      'dividerBefore skips index 0; danger items remain neutral ink at rest and tint only on hover/focus/active.',
      'Escape isolates inside overlays and in-place items mutation recovers focus onto menu panel.',
    ],
    redlineRules: ['no-emoji', 'no-pure-black', 'no-gradient-glow', 'no-brand-hex-leak'],
    docPath: 'contracts/controls.md',
  },
  {
    id: 'bubble-quadrant',
    category: 'chart',
    title: 'Pure-SVG Bubble & Quadrant Chart',
    cssPrimitives: [
      '.lk-chart',
      '.lk-chart__scroll',
      '.lk-chart__svg',
      '.lk-chart-tick',
      '.lk-chart-grid',
      '.lk-chart-ref',
      '.lk-chart-tooltip',
      '.lk-chart-bubble__detail',
      '.lk-chart-bubble__detail-body',
      '.lk-chart-bubble__detail-placeholder',
      '.lk-chart-bubble__detail-actions',
      '.lk-chart-bubble__action',
      '.lk-chart-bubble__action--active',
      '.lk-chart-bubble__node',
      '.lk-chart-bubble__node--dimmed',
      '.lk-chart-bubble__hit',
      '.lk-chart-bubble__label',
    ],
    coreModules: [
      '@linky/ui/core/charts',
      '@linky/ui/core/palette-neutral',
      '@linky/ui/core/position',
      '@linky/ui/core/overlay',
    ],
    vueComponent: 'LkBubbleChart',
    invariants: [
      'Click, Enter, and Space ONLY open/toggle detail (@focus); never emit @filter.',
      'Separate explicit include/exclude/clear buttons emit @filter while keeping all remaining bubbles visible.',
      'Clicking enlarged .lk-chart-bubble__hit focuses the bubble node so Escape stays isolated inside overlays.',
    ],
    redlineRules: ['no-emoji', 'no-pure-black', 'no-gradient-glow', 'no-brand-hex-leak'],
    docPath: 'contracts/charts.md',
  },
  {
    id: 'stacked-bar',
    category: 'chart',
    title: 'Pure-SVG Stacked Bar Chart',
    cssPrimitives: [
      '.lk-chart',
      '.lk-chart__svg',
      '.lk-chart-tooltip',
      '.lk-chart-tooltip__header',
      '.lk-chart-tooltip__close',
      '.lk-chart-legend',
      '.lk-chart-legend__item',
      '.lk-chart-legend__item--muted',
      '.lk-chart-legend__reset',
      '.lk-chart-bar__column',
      '.lk-chart-bar__segment',
      '.lk-chart-bar__segment--dimmed',
      '.lk-chart-bar__weekend',
      '.lk-chart-bar__focus',
    ],
    coreModules: [
      '@linky/ui/core/charts',
      '@linky/ui/core/palette-neutral',
      '@linky/ui/core/position',
      '@linky/ui/core/overlay',
    ],
    vueComponent: 'LkStackedBarChart',
    invariants: [
      'Muting a hovered/focused legend item clears highlight so remaining series never stay dimmed.',
      'Bucket shrink, empty state, or error state closes stale tooltips and releases listeners immediately.',
      'floatingTooltip: false preserves activeIndex; toggling it off calls closeSilent() while close button/Esc calls close().',
    ],
    redlineRules: ['no-emoji', 'no-pure-black', 'no-gradient-glow', 'no-brand-hex-leak'],
    docPath: 'contracts/charts.md',
  },
  {
    id: 'availability-bars',
    category: 'chart',
    title: 'Compact Availability Bars',
    cssPrimitives: [
      '.lk-chart-avail',
      '.lk-chart-avail__strip',
      '.lk-chart-avail__bar',
      '.lk-chart-avail__summary',
      '.lk-chart-avail__rate',
      '.lk-chart-avail__counts',
      '.lk-chart-avail__empty',
      '.lk-chart-tooltip',
    ],
    coreModules: ['@linky/ui/core/charts', '@linky/ui/core/position', '@linky/ui/core/overlay'],
    vueComponent: 'LkAvailabilityBars',
    invariants: [
      'Summary preserves explicit numerator/denominator counts alongside percentage.',
      'Pending slots render dashed strokes via stroke-dasharray.',
      'Tooltips isolate Escape inside overlays and close cleanly when items shrink.',
    ],
    redlineRules: ['no-emoji', 'no-pure-black', 'no-gradient-glow', 'no-brand-hex-leak'],
    docPath: 'contracts/charts.md',
  },
  {
    id: 'latency-waterfall',
    category: 'chart',
    title: 'Segmented Latency Waterfall',
    cssPrimitives: [
      '.lk-chart-waterfall',
      '.lk-chart-waterfall--compact',
      '.lk-chart-waterfall__axis-row',
      '.lk-chart-waterfall__row',
      '.lk-chart-waterfall__axis',
      '.lk-chart-waterfall__tick',
      '.lk-chart-waterfall__list',
      '.lk-chart-waterfall__label',
      '.lk-chart-waterfall__track',
      '.lk-chart-waterfall__svg',
      '.lk-chart-waterfall__value',
      '.lk-chart-waterfall__total',
      '.lk-chart-waterfall__empty',
    ],
    coreModules: ['@linky/ui/core/charts'],
    vueComponent: 'LkLatencyWaterfall',
    invariants: [
      'Supports rows and compact variants with zero chart.js dependency.',
      'Valid 0ms measurements render as <1ms with rect bounds clamped within <= 100 SVG units.',
      'Not-applicable markers (e.g. non-streaming TTFT) render explicit text.',
    ],
    redlineRules: ['no-emoji', 'no-pure-black', 'no-gradient-glow', 'no-brand-hex-leak'],
    docPath: 'contracts/charts.md',
  },
  {
    id: 'timeline-strip',
    category: 'chart',
    title: 'Compact Event Timeline Strip',
    cssPrimitives: ['.lk-chart-timeline', '.lk-chart-timeline__svg', '.lk-chart-timeline__seg', '.lk-chart-timeline__empty'],
    coreModules: ['@linky/ui/core/charts'],
    vueComponent: 'LkTimelineStrip',
    invariants: [
      'Supports equal-width and time-indexed domain modes while preserving original item indices.',
      'SVG uses role="group" with keyboard focus/blur hover emission and touch auto-clear timer.',
    ],
    redlineRules: ['no-emoji', 'no-pure-black', 'no-gradient-glow', 'no-brand-hex-leak'],
    docPath: 'contracts/charts.md',
  },
  {
    id: 'sparkline',
    category: 'chart',
    title: 'Inline SVG Sparkline',
    cssPrimitives: ['.lk-chart-sparkline', '.lk-chart-sparkline__svg', '.lk-chart-sparkline__empty'],
    coreModules: ['@linky/ui/core/charts'],
    vueComponent: 'LkSparkline',
    invariants: [
      'Optional area fill uses flat solid color only with zero gradients or glow.',
      'Renders explicit dots for single-point inputs and isolated finite points in break mode.',
      'Handles constant datasets on a flat midline without NaN coordinates.',
    ],
    redlineRules: ['no-emoji', 'no-pure-black', 'no-gradient-glow', 'no-brand-hex-leak'],
    docPath: 'contracts/charts.md',
  },
] as const

const CONTRACT_MAP = new Map<string, UiContract>(
  LINKY_UI_CONTRACTS.map((contract) => [contract.id, contract]),
)

export function getUiContract(id: UiContractId): UiContract
export function getUiContract(id: string): UiContract | undefined
export function getUiContract(id: string): UiContract | undefined {
  return CONTRACT_MAP.get(id)
}
