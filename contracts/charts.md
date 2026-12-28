# Chart Assembly Contracts

Framework-agnostic specs for all 6 pure-SVG `@linky/ui` chart patterns. Each heading matches an `id` in `LINKY_UI_CONTRACTS` (`@linky/ui/contracts`).

## Shared Chart Redlines

- **Zero `chart.js` / zero runtime deps**: Every chart renders pure inline SVG driven by `@linky/ui/core/charts` geometry helpers.
- **Brand-free neutral core**: Chart engine files and `.lk-chart-*` CSS use neutral `--lk-*` tokens only (with safe fallback values for `--lk-primary-*`). Zero hardcoded Linky primary hexes.
- **Hover gating**: Every `.lk-chart-*:hover` rule MUST reside inside `@media (hover: hover)` so touch taps never leave sticky hover states.
- **DOM-less SSR safety**: All chart engines and Vue wrappers render via `renderToString` when `window` and `document` are `undefined`.
- **Floating tooltip safety (`_chartTooltip` pattern)**:
  - Positioned via `computePopoverPosition` (or centered `computeFloatingTooltipPosition` from `@linky/ui/core/charts`) with `getFloatingZIndex`.
  - Touch overlay auto-dismiss timers use `createTouchAutoDismiss` (`2400ms` default) from `@linky/ui/core/charts` to debounce taps and prevent timer leaks after unmount.
  - Internal scroll inside the tooltip panel MUST be ignored (no close, no reposition).
  - Escape closes the tooltip and calls `preventDefault()` + `stopPropagation()` so enclosing `LkDialog`/`LkDrawer` stays open.
  - Stale invisible tooltips MUST close and release global listeners whenever data shrinks, becomes empty, or enters an error state so Escape is never trapped.
  - Reference pointer behavior for new charts: hover previews and click pins; the pointer may move from the chart into a preview card without closing it; scrolling closes a preview and repositions a pinned card; the close button appears only when pinned.
  - Reference touch behavior for new charts: tapping pins the card over a dimmed scrim with body scroll locked; tapping the same item, the close button, or the scrim closes it. The scrim only reacts to a press that started on it, so the opening tap never closes the card or clicks through.
  - Reference placement for new charts: `10px` gap from the anchor, `8px` viewport gutter, automatic flip.
  - Distinguish `close()` (clears active highlight/selection and emits dismiss/null) from `closeSilent()` (closes tooltip panel and releases listeners WITHOUT clearing `activeIndex` or selection).

## bubble-quadrant

- **CSS primitives**: `.lk-chart`, `.lk-chart__scroll`, `.lk-chart__svg`, `.lk-chart-tick`, `.lk-chart-grid`, `.lk-chart-ref`, `.lk-chart-tooltip`, `.lk-chart-bubble__detail`, `.lk-chart-bubble__detail-body`, `.lk-chart-bubble__detail-placeholder`, `.lk-chart-bubble__detail-actions`, `.lk-chart-bubble__action`, `.lk-chart-bubble__action--active`, `.lk-chart-bubble__node`, `.lk-chart-bubble__node--dimmed`, `.lk-chart-bubble__hit`, `.lk-chart-bubble__label`
- **Core modules**: `@linky/ui/core/charts`, `@linky/ui/core/palette-neutral`, `@linky/ui/core/position`, `@linky/ui/core/overlay`
- **Optional Vue wrapper**: `LkBubbleChart` (`@linky/ui/vue` and `@linky/ui/vue/charts`)
- **Strict interaction invariants**:
  - Clicking a bubble or pressing `Enter`/`Space` ONLY opens or toggles the detail panel (`@focus`). It MUST NEVER emit `@filter` or mutate the active filter.
  - Filtering happens exclusively through separate explicit action buttons: `仅看` (`include`), `排除` (`exclude`), and `恢复` (`clear`).
  - Both `include` and `exclude` MUST keep ALL remaining bubbles visible in the plot: `include` dims non-selected bubbles (`.lk-chart-bubble__node--dimmed`); `exclude` renders the excluded bubble with a dashed stroke (`stroke-dasharray="3 2"`) while leaving other bubbles un-dimmed.
  - Clicking the enlarged transparent hit halo (`.lk-chart-bubble__hit`) MUST move focus onto the bubble node (`[data-test="lk-bubble-node"]`) so `Escape` stays isolated inside `LkDialog`/`LkDrawer`; a second `Escape` closes the outer overlay.
  - Chart SVG carries `role="group"`; supports `empty`, `loading`, and `error` states.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Click/Enter/Space emits `focus` only with zero `filter` events; `仅看` keeps all bubbles rendered and dims siblings; `排除` sets dashed stroke without hiding others; `恢复` clears filter; hit halo click focuses node and first Escape leaves `LkDrawer` open while second Escape closes it; empty/loading/error/SSR render cleanly.

## stacked-bar

- **CSS primitives**: `.lk-chart`, `.lk-chart__svg`, `.lk-chart-tooltip`, `.lk-chart-tooltip__header`, `.lk-chart-tooltip__close`, `.lk-chart-legend`, `.lk-chart-legend__item`, `.lk-chart-legend__item--muted`, `.lk-chart-legend__reset`, `.lk-chart-bar__column`, `.lk-chart-bar__segment`, `.lk-chart-bar__segment--dimmed`, `.lk-chart-bar__weekend`, `.lk-chart-bar__focus`
- **Core modules**: `@linky/ui/core/charts`, `@linky/ui/core/palette-neutral`, `@linky/ui/core/position`, `@linky/ui/core/overlay`
- **Optional Vue wrapper**: `LkStackedBarChart` (`@linky/ui/vue` and `@linky/ui/vue/charts`)
- **Strict interaction invariants**:
  - Uses responsive `viewBox`, optional left/right overlay trend lines, weekend shading, and UTC+8 bucket alignment via `computeStackedBarLayout` / `computeTrendBuckets` / `computeComparisonSeries`.
  - Hovering/focusing a legend item highlights that series and dims others; muting that series via click MUST immediately clear the active legend highlight so remaining visible series are NEVER left dimmed. `恢复全部` resets all muted series.
  - Internal scroll inside `.lk-chart-tooltip` is ignored.
  - Shrinking `buckets`, emptying data, or entering `error` state MUST immediately close any open/invisible tooltip and release its global listeners so `Escape` closes the enclosing `LkDrawer`/`LkDialog`.
  - When `floatingTooltip: false`, hover/focus retains `activeIndex`, focus rect (`.lk-chart-bar__focus`), segment dimming, and clean single `hover-bucket(null, null)` clears on `mouseleave`/`blur`.
  - Toggling `floatingTooltip` from `true` to `false` MUST call `closeSilent()` (closing the tooltip and releasing `Escape` without clearing `activeIndex`). Clicking the pinned tooltip close button, pressing `Escape`, or clicking outside MUST call `close()` (clearing `activeIndex`, dimming, and emitting `hover-bucket(null, null)`).
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Legend mute clears dimming on remaining series; `恢复全部` restores; internal scroll ignored; bucket shrink and error state close stale tooltip and release Escape; `floatingTooltip: false` keeps `activeIndex` and single null events; toggling off uses `closeSilent()`; tooltip close button uses `close()`; SSR renders cleanly.

## availability-bars

- **CSS primitives**: `.lk-chart-avail`, `.lk-chart-avail__strip`, `.lk-chart-avail__bar`, `.lk-chart-avail__summary`, `.lk-chart-avail__rate`, `.lk-chart-avail__counts`, `.lk-chart-avail__empty`, `.lk-chart-tooltip`
- **Core modules**: `@linky/ui/core/charts`, `@linky/ui/core/position`, `@linky/ui/core/overlay`
- **Optional Vue wrapper**: `LkAvailabilityBars` (`@linky/ui/vue` and `@linky/ui/vue/charts`)
- **Strict interaction invariants**:
  - Summary MUST always preserve explicit numerator and denominator counts alongside the percentage (e.g. `(39/40)` in `.lk-chart-avail__counts`). Never hide sample size behind a bare percentage.
  - Future/pending buckets (`pendingFrom`) render dashed strokes (`stroke-dasharray="2 1.5"`) via `computeAvailabilityLayout`.
  - Hover/focus tooltips include explicit `ok/total`, isolate `Escape` inside overlays, and close/release listeners when `items` shrink or become empty.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Summary displays `(ok/total)`; pending bars render dashed stroke; tooltip contains `ok/total` and isolates Escape; shrinking `items` closes stale tooltip so Escape closes `LkDrawer`; empty and SSR render cleanly.

## latency-waterfall

- **CSS primitives**: `.lk-chart-waterfall`, `.lk-chart-waterfall--compact`, `.lk-chart-waterfall__axis-row`, `.lk-chart-waterfall__row`, `.lk-chart-waterfall__axis`, `.lk-chart-waterfall__tick`, `.lk-chart-waterfall__list`, `.lk-chart-waterfall__label`, `.lk-chart-waterfall__track`, `.lk-chart-waterfall__svg`, `.lk-chart-waterfall__value`, `.lk-chart-waterfall__total`, `.lk-chart-waterfall__empty`
- **Core modules**: `@linky/ui/core/charts`
- **Optional Vue wrapper**: `LkLatencyWaterfall` (`@linky/ui/vue` and `@linky/ui/vue/charts`)
- **Strict interaction invariants**:
  - Supports both `rows` (labeled phase grid + axis + total) and `compact` (inline stacked bar) variants via `computeWaterfallLayout`.
  - A valid `0ms` measurement renders as `<1ms` (never omitted as missing), and segment geometry (`x + width`) clamps strictly within `<= 100` SVG units even for trailing `0ms` phases.
  - Non-applicable markers (such as TTFT on non-streaming requests) render explicit `不适用` text.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: `0ms` phase displays `<1ms`; trailing `0ms` rect satisfies `x + width <= 100`; `notApplicable` marker renders `不适用`; `compact`, empty, and SSR render cleanly.

## timeline-strip

- **CSS primitives**: `.lk-chart-timeline`, `.lk-chart-timeline__svg`, `.lk-chart-timeline__seg`, `.lk-chart-timeline__empty`
- **Core modules**: `@linky/ui/core/charts`
- **Optional Vue wrapper**: `LkTimelineStrip` (`@linky/ui/vue` and `@linky/ui/vue/charts`)
- **Strict interaction invariants**:
  - Supports equal-width mode and time-indexed mode (`domainStart`/`domainEnd`), filtering out-of-domain items cleanly while preserving original item indices in hover events.
  - SVG carries `role="group"` with keyboard-focusable segments (`focus`/`blur` emit index and `null`) and `createTouchAutoDismiss` (`2400ms`) touch auto-clear timer.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: `data-mode="time"` clips out-of-bounds entries while emitting original indices; `role="group"` present; focus/blur emits hover index and `null`; empty and SSR render cleanly.

## sparkline

- **CSS primitives**: `.lk-chart-sparkline`, `.lk-chart-sparkline__svg`, `.lk-chart-sparkline__empty`
- **Core modules**: `@linky/ui/core/charts`
- **Optional Vue wrapper**: `LkSparkline` (`@linky/ui/vue` and `@linky/ui/vue/charts`)
- **Strict interaction invariants**:
  - Optional `showArea` renders a flat solid fill only (zero `<linearGradient>` or glow filters).
  - Single-point datasets and isolated finite points under `nullMode: 'break'` render explicit dot markers (`data-test="lk-sparkline-dot"`).
  - Constant datasets render cleanly on a flat midline without division-by-zero `NaN` coordinates.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Line, flat area, and end dot render; `nullMode: 'break'` draws dots for isolated finite points; single-point, empty, and SSR render cleanly.
