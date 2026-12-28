# @linky/ui

Agent-Native, framework-agnostic design tokens, CSS primitives, pure TypeScript cores, redline lint guard, and verified assembly contracts for Linky products (with optional Vue 3 wrappers).

- Zero runtime dependencies and zero Node built-ins in `src/` / `dist/`
- Pre-built `dist/` committed alongside source for zero-config GitHub tarball installs
- Flat light-mode palette: no gradients, no glow, no pure black, no status dots, no emoji/dingbats
- Neutral multi-brand entries (`tokens-neutral.css`, `theme-neutral.css`, `primitives-neutral.css`, `vue-neutral.css`)

## Design Spec

Read [DESIGN.md](DESIGN.md) before building or changing any UI. It defines page layout, component choice, copy, and number formats, and links to the assembly contracts. It ships with the package, so the installed version always matches the installed tokens (`@linky/ui/DESIGN.md`).

## Install

```sh
bun add @linky/ui@github:Synflux-AI/linky-ui#v0.7.2
```

## Usage

### 1. Tailwind CSS v4 (React / Vue)

Import Tailwind first, then load the `@linky/ui` theme bridge:

```css
@import 'tailwindcss';
@import '@linky/ui/theme.css';
```

### 2. Framework-less HTML (Cloudflare Workers / Vue without Tailwind)

Import the standalone token variables and optional compact `.lk-*` primitives (no global element resets):

```css
@import '@linky/ui/tokens.css';
@import '@linky/ui/primitives.css';
```

```html
<div class="lk-card">
  <button class="lk-btn lk-btn--primary" type="button">Save</button>
  <span class="lk-badge lk-badge--ok">Healthy</span>
</div>
```

### 3. Pure Cloudflare Workers (`<style nonce="...">`)

Use `@linky/ui/css` to inline design tokens and compact primitives without Vite or runtime `node:fs`:

```ts
import { TOKENS_CSS, PRIMITIVES_CSS } from '@linky/ui/css'
import { formatVersionBannerText } from '@linky/ui/core/version'

export function renderPage(nonce: string, body: string): string {
  return `<style nonce="${nonce}">${TOKENS_CSS}\n${PRIMITIVES_CSS}</style>${body}`
}

const bannerText = formatVersionBannerText({ isAdmin: false })
```

### 4. Vue 3 Components (`@linky/ui/vue`)

Pre-compiled TypeScript `defineComponent` + `h()` render functions with zero Tailwind dependency and an optional `vue >= 3.5.0` peer dependency.

Non-Tailwind Vue 3 + Vite:

```css
@import '@linky/ui/vue.css';
```

Tailwind CSS v4 + Vue 3:

```css
@import 'tailwindcss';
@import '@linky/ui/theme.css';
@import '@linky/ui/vue.css';
```

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { createToastStore } from '@linky/ui/core/toast'
import { LkButton, LkDialog, LkInput, LkToastHost, LkVersionBanner } from '@linky/ui/vue'

const open = ref(false)
const name = ref('')
const toasts = createToastStore()
</script>

<template>
  <LkVersionBanner :has-update="false" />
  <LkButton variant="primary" @click="open = true">New Item</LkButton>
  <LkDialog v-model:open="open" title="Create Item">
    <LkInput v-model="name" placeholder="Name" />
    <template #footer>
      <LkButton variant="primary" @click="toasts.ok('Saved'); open = false">Save</LkButton>
    </template>
  </LkDialog>
  <LkToastHost :store="toasts" />
</template>
```

### 5. Pure TypeScript Core, Redline Lint Guard & Contracts

```ts
import { LINKY_TOKENS } from '@linky/ui/tokens'
import { resolvePresetRange, cacheRatePct, pickSeriesColor } from '@linky/ui/core'
import { lintUiFiles, formatUiLintReport } from '@linky/ui/core/lint'
import { LINKY_UI_CONTRACTS, getUiContract } from '@linky/ui/contracts'

const range = resolvePresetRange('24h')
const rate = cacheRatePct(99_999, 100_000) // "99.99%"
const primary = LINKY_TOKENS.color.primary[600] // "#3e4ebc"
const series = pickSeriesColor(0) // "#3e4ebc"

const violations = lintUiFiles([{ filePath: 'src/Card.vue', content: '<div class="lk-card"></div>' }], { multiBrand: true })
console.log(formatUiLintReport(violations))
const bubbleContract = getUiContract('bubble-quadrant') // verified against dist/
void LINKY_UI_CONTRACTS
```

See [contracts/README.md](contracts/README.md), [contracts/controls.md](contracts/controls.md), and [contracts/charts.md](contracts/charts.md) for Vue 3, React 19, and Cloudflare Workers assembly contracts.

## Upgrading to v0.7.0

Class names, exports, and component APIs are unchanged, but default visuals follow `DESIGN.md`: taller controls (36px / 30px), 8px control and 16px dialog radii, a lighter `--lk-ink`, solid primary segmented selection, primary-colored ghost text buttons, and a 48px default drawer stack inset. Compare screenshots before upgrading.

To keep the previous sizes, override the tokens after importing the stylesheet:

```css
:root {
  --lk-control-h: 32px;
  --lk-control-h-sm: 28px;
  --lk-radius-control: 6px;
  --lk-radius-dialog: 12px;
  --lk-ink: #1e293b;
}
```

## Subpath Exports

| Subpath | Target |
| --- | --- |
| `@linky/ui/tokens-neutral.css` | Brand-free neutral `:root` CSS custom properties (zero `#3e4ebc`, zero `--lk-primary-*`) |
| `@linky/ui/tokens.css` | Pure `:root` CSS custom properties (imports `tokens-neutral.css` + `--lk-primary-*`) |
| `@linky/ui/theme-neutral.css` | Brand-free Tailwind CSS v4 `@theme` bridge (zero `--color-primary-*`) |
| `@linky/ui/theme.css` | Full Tailwind CSS v4 `@theme` bridge |
| `@linky/ui/primitives.css` | Optional `.lk-*` classes, imports `tokens.css` + `_primitives-core.css` (`:where()` low-specificity hover guards, zero hardcoded brand hexes in core) |
| `@linky/ui/primitives-neutral.css` | Brand-free `.lk-*` primitives importing `tokens-neutral.css` + `_primitives-core.css` (zero `#3e4ebc` leakage) |
| `@linky/ui/css` | Inlinable `TOKENS_NEUTRAL_CSS`, `TOKENS_CSS`, `PRIMITIVES_CSS`, `PRIMITIVES_NEUTRAL_CSS`, `THEME_NEUTRAL_CSS`, and `THEME_CSS` string exports for Workers (zero `@import`) |
| `@linky/ui/vue` | Pre-compiled Vue 3 components (33 total, incl. Batch 1A controls & Batch 1B pure-SVG charts) |
| `@linky/ui/vue/charts` | Standalone barrel for the 6 pure-SVG Vue 3 chart components (zero `chart.js`, zero runtime deps) |
| `@linky/ui/vue.css` | Standalone Vue component styles (imports `primitives.css` + `_vue-core.css`, no global resets) |
| `@linky/ui/vue-neutral.css` | Brand-free standalone Vue component styles (imports `primitives-neutral.css` + `_vue-core.css`, zero `#3e4ebc` leakage) |
| `@linky/ui/tokens` | `LINKY_TOKENS` JS mirror for Canvas / SVG / chart runtimes |
| `@linky/ui/core` | Barrel re-export of all core utilities |
| `@linky/ui/core/overlay` | Drawer/dialog stack, body scroll lock, backdrop click guard |
| `@linky/ui/core/time` | `Asia/Shanghai` (+08:00) parsing, formatting, presets, range validation |
| `@linky/ui/dom/log-range` | Framework-free grouped log range picker, mobile menu and UTC+8 calendar with second-precision time inputs |
| `@linky/ui/core/calendar` | Monday-first 6x7 month grid and two-click range picker state helper |
| `@linky/ui/core/palette-neutral` | Brand-free `ERROR_PALETTE`, `OTHER_COLOR`, `pickPaletteColor`, and `mapRankColors` |
| `@linky/ui/core/palette` | Chart series palette, warm error ramp, semantic color map |
| `@linky/ui/core/fmt` | USD cost, compact count/token formatting, floored cache hit rate |
| `@linky/ui/core/no-emoji` | Regexes and scanner for disallowing emoji and UI dingbat glyphs |
| `@linky/ui/core/lint` | Pure TS UI redline lint guard (7 rules, mask-image alpha & progressbar exemptions, ignore directives, zero Node built-ins) |
| `@linky/ui/core/version` | Version manifest polling (banner short-circuit & JSON content-type guard), role-aware upgrade copy, and chunk error recovery (`canReload`, `requireStorageLock`, `onReloadBlocked`) |
| `@linky/ui/core/toast` | Bounded toast notification store with injectable timers |
| `@linky/ui/core/position` | Clamped popover/menu positioning with vertical auto-flip and `maxHeight` |
| `@linky/ui/core/sort` | Three-state sort cycle (`desc -> asc -> none`) and direction helper |
| `@linky/ui/core/clipboard` | SSR-safe clipboard copy helper with `execCommand('copy')` fallback |
| `@linky/ui/core/compare-switch` | Sliding comparison switch width/shift geometry, cyclic stepping, and click-vs-hover resolver |
| `@linky/ui/core/time-range` | UTC+8 preset resolution, range validation/clamping, comparison periods, and linked query parsing |
| `@linky/ui/core/request-gate` | FIFO concurrency limiter with synchronous slot handoff and `AbortSignal` support |
| `@linky/ui/core/form` | Non-credential `autocomplete` detection and password-manager suppression attributes |
| `@linky/ui/core/clock` | Reference-counted shared relative clock (`30_000ms` SSR-safe singleton) and dual-timezone display model |
| `@linky/ui/core/select` | Pure TS select core: filtering, keyboard active-index cycling, multi-select toggle/selectAll/invert, summary, clamped panel positioning |
| `@linky/ui/core/filters` | Include/exclude drafts and checked sets for filters |
| `@linky/ui/dom/filters` | Native `mountFilterSelect` and `mountActiveFilterBar` with [assembly contracts](contracts/controls.md#filter-select). Load the primitives stylesheet and invoke each disposer before remounting. |
| `@linky/ui/core/charts` | Pure TS bubble/quadrant scales & label placement, focus/filter redline state helpers, stacked bar layout, UTC+8 trend buckets/comparison series, monitor mini-chart geometry, and floating tooltip positioning/touch auto-dismiss |
| `@linky/ui/contracts` | Typed Agent-Native contract registry (`LINKY_UI_CONTRACTS`, `getUiContract`) verified against `dist/` |
| `@linky/ui/DESIGN.md` | Design spec for people and agents: layout, component choice, copy, formats, and review checklist |
| `@linky/ui/contracts/*` | High-density Markdown assembly contracts (`contracts/README.md`, `contracts/controls.md`, `contracts/charts.md`) |

## Quick Reference

### CSS Entry Points (Neutral vs. Brand)

| Entry | Contents | When to use |
| --- | --- | --- |
| `@linky/ui/tokens.css` | Neutral tokens + `--lk-primary-*` (`#3e4ebc`) | Default Linky brand products (no Tailwind) |
| `@linky/ui/tokens-neutral.css` | Neutral `:root` tokens only (zero brand blue) | Non-Linky or custom-brand surfaces |
| `@linky/ui/primitives.css` | Opt-in `.lk-*` classes, imports `tokens.css` (zero global resets) | Framework-less HTML or Vue without Tailwind |
| `@linky/ui/primitives-neutral.css` | Opt-in `.lk-*` classes, imports `tokens-neutral.css` (zero brand blue) | Custom-brand products supplying their own `--lk-primary-*` |
| `@linky/ui/theme.css` | Full Tailwind CSS v4 `@theme` bridge | Tailwind v4 apps using Linky brand |
| `@linky/ui/theme-neutral.css` | Brand-free Tailwind CSS v4 `@theme` bridge | Tailwind v4 apps supplying their own primary palette |
| `@linky/ui/vue.css` | Structural styles for `@linky/ui/vue`, imports `primitives.css` | Any app using `@linky/ui/vue` with Linky brand |
| `@linky/ui/vue-neutral.css` | Structural styles for `@linky/ui/vue`, imports `primitives-neutral.css` | Any app using `@linky/ui/vue` with custom brand tokens |
| `@linky/ui/css` | Inlinable `TOKENS_NEUTRAL_CSS`, `TOKENS_CSS`, `PRIMITIVES_CSS`, `PRIMITIVES_NEUTRAL_CSS`, `THEME_NEUTRAL_CSS`, `THEME_CSS` | Cloudflare Workers `<style nonce="...">` (zero `@import`) |

### `@linky/ui/core/*` Modules

| Subpath | Key exports |
| --- | --- |
| `@linky/ui/core` | Barrel re-export of all core utilities below |
| `@linky/ui/core/version` | `normalizeVersion`, `isDevVersion`, `formatVersionBannerText`, `readMetaVersion`, `createVersionWatcher` (`ignoreDev`), `installChunkRecovery` (`canReload` before `cooldown`) |
| `@linky/ui/core/overlay` | `pushOverlay`, `popOverlay`, `isTopOverlay`, `subscribeOverlayOpen`, `getTopOverlayZ`, `getFloatingZIndex`, `lockBodyScroll`, `unlockBodyScroll`, `shouldIgnoreBackdropClick`, `BACKDROP_DRAG_THRESHOLD_PX`, `isImeComposing`, `computeStackedDrawerWidth`, `DEFAULT_DRAWER_BASE_WIDTH`, `DEFAULT_DRAWER_STACK_INSET`, `DEFAULT_DRAWER_MIN_WIDTH` |
| `@linky/ui/core/time` | `BUSINESS_TIME_ZONE`, `parseBusinessDateTime`, `getBusinessDateParts`, `formatBusinessDate`, `formatBusinessDateTime`, `getBrowserIsBusinessTz`, `addBusinessDays`, `resolvePresetRange`, `typeClockInput`, `validateCustomRange` |
| `@linky/ui/core/calendar` | `WEEKDAY_LABELS`, `buildMonthGrid`, `pickRangeDate` |
| `@linky/ui/core/palette-neutral` | `ERROR_PALETTE`, `OTHER_COLOR`, `pickPaletteColor`, `mapRankColors` |
| `@linky/ui/core/palette` | `SERIES_PALETTE`, `SEMANTIC_COLORS`, `pickSeriesColor`, `buildRankColorMap` (+ neutral re-exports) |
| `@linky/ui/core/fmt` | `formatMoney`, `formatCostDetail`, `formatCostShort`, `formatTokens`, `formatCountShort`, `cacheRatePct` |
| `@linky/ui/core/no-emoji` | `EMOJI_REGEX`, `DISALLOWED_UI_GLYPH_REGEX`, `findDisallowedEmoji` |
| `@linky/ui/core/lint` | `ALL_UI_LINT_RULES`, `lintUiSource`, `lintUiFiles`, `formatUiLintReport` |
| `@linky/ui/core/toast` | `createToastStore` (`show`, blank guard, `dedupeKey`, per-tone `durations`) |
| `@linky/ui/core/position` | `computePopoverPosition`, `measureNaturalHeight` |
| `@linky/ui/core/sort` | `cycleSortState`, `getSortDirection` |
| `@linky/ui/core/clipboard` | `copyText` |
| `@linky/ui/core/compare-switch` | `estimateComparisonOptionWidthRem`, `computeComparisonGeometry`, `nextComparisonValue`, `resolveComparisonClick`, `isElementHoverExpanded` |
| `@linky/ui/core/time-range` | `TIME_RANGE_PRESET_LABELS`, `getTimeRangePresetOptions`, `addBusinessMonths`, `countDateRangeDays`, `resolveTimeRange`, `validateDateRange`, `clampDateRange`, `computeComparisonPeriod`, `parseLinkedTimeRange` |
| `@linky/ui/core/request-gate` | `createRequestGate`, `RequestGate` |
| `@linky/ui/core/form` | `isCredentialAutocomplete`, `getNonCredentialInputAttrs` |
| `@linky/ui/core/clock` | `DEFAULT_RELATIVE_CLOCK_INTERVAL_MS`, `createSharedClock`, `subscribeRelativeClock`, `getRelativeClockNow`, `formatTimeDisplayModel` |
| `@linky/ui/core/select` | `filterSelectOptions`, `moveActiveOptionIndex`, `toggleMultiSelectValue`, `selectAllOptionValues`, `invertOptionValues`, `formatMultiSelectSummary`, `computeSelectPanelPosition` |
| `@linky/ui/core/filters` | `applyFilterAction`, `checkedFilterValues`, `resolveFilterValue`, `equalFilterValues` |
| `@linky/ui/core/charts` | `computeMedian`, `buildBubbleScales`, `buildQuadrantScales`, `placeBubbleLabels`, `placeQuadrantLabels`, `createBubbleFocusState`, `toggleBubbleFocus`, `clearBubbleFocus`, `reconcileBubbleFocus`, `applyBubbleFilterAction`, `getBubbleFilterActions`, `getNextBubbleFilterAction`, `getBubbleVisualState`, `CHART_SERIES_PALETTE`, `niceAxisMax`, `barSegmentPath`, `rankStackedSeries`, `computeStackedBarLayout`, `getTrendBucketKey`, `formatTrendBucketLabel`, `getTrendBucketWeekday`, `isWeekendTrendBucket`, `getTrendBucketStartMs`, `computeTrendBuckets`, `shiftToCurrentBucketKey`, `getComparisonLineMeta`, `computeComparisonSeries`, `AVAILABILITY_COLORS`, `classifyAvailability`, `computeAvailabilityLayout`, `WATERFALL_PALETTE`, `computeWaterfallLayout`, `computeTimelineLayout`, `computeSparklinePath`, `DEFAULT_TOUCH_AUTO_DISMISS_MS`, `computeFloatingTooltipPosition`, `createTouchAutoDismiss` |
| `@linky/ui/contracts` | `LINKY_UI_CONTRACTS`, `getUiContract`, `UiContract`, `UiContractId`, `UiContractCategory` |
| `@linky/ui/contracts/*` | `README.md`, `controls.md`, `charts.md` |

### `@linky/ui/vue` Components (33)

| Component | Purpose | Notable props / slots / typing |
| --- | --- | --- |
| `LkButton` | Compact action button | `variant` (`primary`, `secondary`, `ghost`, `danger`, `danger-ghost`, `danger-quiet`), `size`, `icon`, `loading`, `disabled`, `type` |
| `LkBadge` | Flat status/category label | `tone` (`brand`, `neutral`, `outline`, `ok`, `warn`, `err`); zero status dots |
| `LkInput` | Text/number input with anti-autofill | `v-model`, `type`, `placeholder`, `invalid`, `disabled`, `autocomplete`, `disablePasswordManagers` |
| `LkSwitch` | Boolean toggle switch | `v-model`, `label`, `disabled` |
| `LkSegmented` | Horizontal segmented control | Generic `modelValue`/`options` (`T extends string \| number`), `plain`, `size` (`md`, `lg`), `asTabs`, `mobileFill`, item `tone` (`default`, `danger`), `dividerBefore`/`testId`/`attrs`, `#option` |
| `LkNotice` | Inline alert/status banner | `tone` (`info`, `ok`, `warn`, `alert`, `err`), `title`, `#default` |
| `LkTabs` | Underline tablist with roving focus | Generic `modelValue`/`items` (`T extends string \| number`), `ariaLabel`, item `count`/`dividerBefore`/`testId`, `#option`, `#after`, mobile `overflow-y: hidden` |
| `LkEmpty` | Centered empty state | `title`, `description`, `dashed`, `#icon`, `#default`, `#action` |
| `LkPagination` | Compact pager | `v-model:page`, `pageSize`, optional `total`/`totalPages`/`hasNext`, `showTotal`, `showPageSize`, `pageSizeOptions`, `showJump`, `jumpOnBlur`, `prevLabel`/`nextLabel`, `testIdPrefix`, `#summary`, `@update:pageSize` |
| `LkCopyButton` | Clipboard copy button with auto-reset | `text`, `label`, `copiedLabel`, `resetMs`, `icon`, `.is-copied` state, `#default`, `#copied`, `#icon`, `@copied`, `@copied-change`, `@error`, exposed `{ copied }` |
| `LkTableSortButton` | Sortable table column header button | `label`, `direction`, `align` (`left`, `center`, `right`), `iconPosition` (`end`, `start`, `auto`), `block`, `pill`, `disabled`, `#icon` |
| `LkSelect` | Teleported combobox dropdown | Generic `modelValue`/`options` (`T extends string`), `block`, `size`, `placement`, `teleportTo`; single-root `.lk-select-host` (`class`/`style` on root, other attrs on `<button>`) |
| `LkRowActionsMenu` | Row overflow action menu | `items` (`danger`, `disabled`, `dividerBefore`), `label`, `size`, `placement`, `teleportTo`, `#trigger`, `@select`; single-root `.lk-row-actions-host` |
| `LkDialog` | Modal dialog with overlay stack | `v-model:open`, `title`, `width`, `busy` (close-lock), `closeOnBackdrop`, `closeOnEsc`, `showClose`, `#header`, `#default`, `#footer` |
| `LkConfirmDialog` | Confirmation dialog built on `LkDialog` | `v-model:open`, `title`, `message`, `confirmText`, `cancelText`, `danger`, `loading`, `@confirm`, `@cancel` |
| `LkDrawer` | Side drawer / mobile bottom sheet | `v-model:open`, `title`, `size` (`form`, `detail`, `wide`), `mobileFullScreen`, `busy` (close-lock), `#header`, `#default`, `#footer` |
| `LkToastHost` | Teleported toast stack renderer | `store`, `teleportTo` |
| `LkVersionBanner` | Sticky upgrade notification bar | `watcher` or controlled `hasUpdate`/`latestVersion`, `isAdmin`, `refreshLabel`, `dismissible`, `@refresh`, `@dismiss` |
| `LkComparisonSwitch` | Sliding comparison period switch | Generic `modelValue`/`options`, peek+fade collapse, expand-left on hover/focus, cyclic click on touch/keyboard |
| `LkTimeRangeSegmented` | Compact responsive range bar | Wraps `LkSegmented` with compact padding, `size` (`md`, `lg`), `mobileFill`, `asTabs`, `plain`, `#option` |
| `LkDateRangePopover` | Custom UTC+8 date range popover | Calendar grid, optional quick `presets`, `maxDays`/`minDate`/`maxDate`/`allowFuture`, Esc/outside isolation, `#trigger`, `@apply`, `@cancel` |
| `LkRangePageHeader` | Page header with aligned controls | `title`, `subtitle`, `timezone`, `headingTag`, `#title`, `#subtitle`, `#controls`, `#default` |
| `LkActiveFilterBar` | Removable active filter chips | `items` (flat neutral/brand/danger chips, optional monospace `code`, zero dot-pills), `prefixLabel`, `clearLabel`, `@remove`, `@clear`, `#chip`, `#value`, `#default` |
| `LkStatCard` | Flat compact KPI stat card | `label`, `value` (`tabular-nums`, `--lk-stat-value-size`), `delta`, `subtext`, `tone`/`deltaTone`/`subtextTone`, `surface` (`default`, `danger-active`), `dot`, `reserveMeta`, `size`, `dense`, `compact`, `embedded`, `wrapValue`, `inlineMeta`, `#value-extra`, `#value-tip`, `#meta` |
| `LkInfoTip` | Accessible hover/focus/click info popover | `label`, `text`, `points`, `placement`, `teleportTo`, `span[role="button"]` trigger safe inside `<label>`, Esc isolation, ordered list numbering, stubbed-Teleport guard |
| `LkRefreshButton` | Rectangular refresh button | `loading`, `task`, `label` (wrapped in `.lk-refresh-btn__label`), `iconOnly`, `size`, `variant`, spinning inline SVG, `@busy-change`, exposed `{ busy }`, never `rounded-full` |
| `LkLastUpdated` | Subtle `tabular-nums` timestamp | `value` (semantic `<time datetime>`), `label`, `emptyText`, `withSeconds`, `relative`, `refreshMs`, `nativeTitle`, `block`, `showRefresh`, `loading`, `#default`, `#value`, `#refresh`, `@refresh` |
| `LkBubbleChart` | Pure-SVG bubble & quadrant chart | Click/Enter/Space ONLY opens/toggles detail (`@focus`); explicit `仅看` / `排除` / `恢复` buttons emit `@filter` (`include` / `exclude` / `clear`) keeping remaining bubbles visible; `#detail`, `#tooltip`, `#legend`, `#empty`, `#loading`, `#error` |
| `LkStackedBarChart` | Pure-SVG stacked bar + overlay trend lines | Responsive `viewBox`, left/right overlay axes, legend hover highlight & click mute/`恢复全部`, floating tooltip (`computePopoverPosition`, internal scroll ignored, Esc isolated) |
| `LkAvailabilityBars` | Compact availability status bar strip | Equal-width bars with pending dashed state, summary preserving explicit `ok/total` counts, hover/focus tooltip, keyboard navigation |
| `LkLatencyWaterfall` | Segmented latency waterfall bar | `rows` and `compact` variants, sequential/explicit offsets, TTFT marker & `不适用` handling, valid `0ms` measurement (`<1ms`) |
| `LkTimelineStrip` | Compact event/status timeline strip | Equal-width or time-indexed mode, value-scaled heights, keyboard navigation, touch auto-clear timer |
| `LkSparkline` | Compact inline SVG sparkline | Line + optional flat solid area (zero gradients), single-point dot, flat midline, null break/skip modes |

### Visual & Interaction Red-Lines

- Flat light-mode palette only; no dark mode rules.
- Zero system emoji or UI dingbats across code, UI copy, tests, and docs.
- Zero `#000000` / `#000`, zero gradients, and zero glow effects.
- Zero left-side thick accent stripes on cards or notices (use uniform 1px 4-side borders).
- Zero status dots inside badges.
- Zero `rounded-full` refresh action buttons (use `--lk-radius-control`).
- Mobile `<640px` `.lk-input` stays at `font-size: 16px` to prevent iOS auto-zoom.

## Development

```sh
bun install --frozen-lockfile
bun run check
git diff --exit-code dist/
```

`dist/` is committed to the repository and verified by CI. Always run `bun run check` and commit updated `dist/` artifacts whenever `src/` changes.
