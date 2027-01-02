# Control Assembly Contracts

Framework-agnostic specs for shared `@linky/ui` control patterns. Each heading matches an `id` in `LINKY_UI_CONTRACTS` (`@linky/ui/contracts`).

## tabs

- **CSS primitives**: `.lk-tabs`, `.lk-tabs__divider`, `.lk-tabs__after`, `.lk-tabs__item`, `.lk-tabs__count`
- **Core modules**: `@linky/ui/core/lint`
- **Optional Vue wrapper**: `LkTabs` (generic `modelValue`/`items`, `#option`, `#after`)
- **Invariants**:
  - Container uses `role="tablist"`; each item uses `role="tab"`, `aria-selected`, and roving `tabindex` (`0` on active or first enabled item, `-1` elsewhere).
  - `ArrowRight` / `ArrowLeft` / `Home` / `End` skip disabled tabs, wrap around, move focus, and emit the selected value.
  - Skip rendering `dividerBefore` at index `0`. Keep horizontal scroll with `overflow-y: hidden` and hidden scrollbar on narrow viewports.
  - Underline active indicator uses `border-bottom-color` (never thick side stripe or filled dark block).
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Divider skipped at index 0; `#option` and `#after` slots render; `ArrowRight` skips disabled tab and updates focus and value; SSR renders cleanly.

## segmented

- **CSS primitives**: `.lk-segmented`, `.lk-segmented__divider`, `.lk-segmented__item`, `.lk-segmented__item--danger`, `.lk-segmented--plain`, `.lk-segmented--lg`, `.lk-segmented--mobile-fill`
- **Core modules**: `@linky/ui/core/lint`
- **Optional Vue wrapper**: `LkSegmented` (generic `modelValue`/`options`, `plain`, `size`, `asTabs`, `mobileFill`, item `tone`, `#option`)
- **Invariants**:
  - Default mode renders `role="group"` with `aria-pressed`; `asTabs` mode renders `role="tablist"` with `role="tab"`, `aria-selected`, roving `tabindex`, and `ArrowLeft`/`ArrowRight`/`Home`/`End` skipping disabled options (guarded by `isImeComposing`).
  - Height `36px` track (`--lk-control-h`) with uniform `1px` border and `2px` padding, `30px` item (`calc(var(--lk-control-h) - 6px)`), solid `--lk-primary-600` active item with `--lk-surface` text; `plain` drops the border and uses `--lk-primary-50` / `--lk-primary-700`. `size="lg"` uses `38px` track, `32px` items, `13px` font size.
  - Option-level `tone="danger"` renders the active item as solid `--lk-err` with `--lk-surface` text, or `--lk-err-soft` / `--lk-err` in `plain` mode.
  - Sanitize `on*` event handler keys out of item `attrs` before spreading to prevent injection/double-binding.
  - `mobileFill` switches to full-width flex fill on `<640px` with ellipsis truncation.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: `asTabs` switches ARIA roles/attributes and drops `aria-pressed`; `size="lg"` and item `tone="danger"` classes apply; `dividerBefore` skips index 0; `onClick`/`onclick` in `attrs` are stripped; `mobileFill` applies `.lk-segmented--mobile-fill`.

## time-range-segmented

- **DOM**: `mountLogRangeControl(host, options)` from `@linky/ui/dom/log-range`. Pass grouped `{ value, label }` presets (reserve `custom` for the picker), selected `value`, inclusive UTC epoch millisecond limits `minMs`/`nowMs`, and the initial `startMs`/`endMs`. `onChange` emits `{ preset }` or `{ startMs, endMs }` on Apply. Call the returned disposer before remount. The mobile trigger opens grouped choices. Escape discards the draft and restores focus.

- **CSS primitives**: `.lk-segmented`, `.lk-segmented__item`, `.lk-segmented--mobile-fill`, `.lk-time-range`
- **Core modules**: `@linky/ui/core/time`, `@linky/ui/core/time-range`
- **Optional Vue wrapper**: `LkTimeRangeSegmented` (wraps `LkSegmented`)
- **Invariants**:
  - Preserves all `segmented` ARIA and keyboard invariants with default `aria-label="时间范围"`.
  - Resolves presets strictly in `Asia/Shanghai` (`+08:00`) via `resolveTimeRange` / `parseLinkedTimeRange`.
  - Compact responsive padding (`6px` at `<480px`, `8px` at `480px-639px`) prevents wrapping or clipping on mobile.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Class list includes `.lk-segmented.lk-time-range`; `#option` slot and `mobileFill` forward cleanly; clicking option updates `modelValue`.

## comparison-switch

- **CSS primitives**: `.lk-compare-switch`, `.lk-compare-switch__viewport`, `.lk-compare-switch__viewport--peek-right`, `.lk-compare-switch__viewport--peek-left`, `.lk-compare-switch__track`, `.lk-compare-switch__option`, `.lk-compare-switch__option--before`, `.lk-compare-switch__option--after`
- **Core modules**: `@linky/ui/core/compare-switch`
- **Optional Vue wrapper**: `LkComparisonSwitch`
- **Invariants**:
  - Geometry CSS variables (`--lk-compare-collapsed`, `--lk-compare-expanded`, `--lk-compare-track`, `--lk-compare-shift`) come strictly from `computeComparisonGeometry`.
  - Hover expansion rules MUST live inside `@media (hover: hover)`; `:focus-visible` expansion stays outside so keyboard users always see all options.
  - Non-hover clicks (touch or keyboard) cycle to the next option via `nextComparisonValue`; pointer-hover expanded clicks select the clicked option directly via `resolveComparisonClick`.
  - Unknown `modelValue` falls back safely in geometry and `aria-label` so clicking advances to the next valid option.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Verify collapsed width, shift var, and `--peek-right`/`--peek-left` toggling; non-hover click cycles; `(hover: hover)` click selects target directly; missing value fallback `aria-label`.

## date-range-popover

- **CSS primitives**: `.lk-date-range-host`, `.lk-date-range__trigger`, `.lk-date-range__panel`, `.lk-date-range__header`, `.lk-date-range__slots`, `.lk-date-range__presets`, `.lk-date-range__grid`, `.lk-date-range__cell`, `.lk-date-range__summary`, `.lk-date-range__summary--err`, `.lk-date-range__footer`
- **Core modules**: `@linky/ui/core/time`, `@linky/ui/core/calendar`, `@linky/ui/core/time-range`, `@linky/ui/core/position`, `@linky/ui/core/overlay`
- **Optional Vue wrapper**: `LkDateRangePopover`
- **Invariants**:
  - Calendar grid uses `role="group"` (Monday-first 6x7 via `buildMonthGrid`) and two-click selection via `pickRangeDate` in `Asia/Shanghai` (`+08:00`).
  - Validation via `validateDateRange` locks the Apply button and renders `role="alert"` summary when exceeding `maxDays`, violating `minDate`/`maxDate`/`allowFuture`, or inverted.
  - Floating panel positions via `computePopoverPosition` above active overlays (`getFloatingZIndex`).
  - Pressing `Escape` inside the panel closes ONLY the popover (restoring focus and emitting `cancel`), leaving any enclosing `LkDialog`/`LkDrawer` open; outside `pointerdown` and `subscribeOverlayOpen` dismiss cleanly.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-single-side-accent-border`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Invalid range disables Apply and shows `role="alert"`; preset click resolves valid UTC+8 bounds; Escape closes popover without closing enclosing `LkDialog`; outside click dismisses; custom `#trigger` receives attrs cleanly.

## range-page-header

- **CSS primitives**: `.lk-range-header`, `.lk-range-header__heading`, `.lk-range-header__title-row`, `.lk-range-header__title`, `.lk-range-header__tz`, `.lk-range-header__subtitle`, `.lk-range-header__controls`
- **Core modules**: `@linky/ui/core/time-range`
- **Optional Vue wrapper**: `LkRangePageHeader`
- **Invariants**:
  - Uses semantic `<header>` with configurable `headingTag` (`h1` default, `h2`/`h3` for nested sections).
  - Controls group aligns right (`margin-left: auto`, `min-height: var(--lk-control-h)`) and wraps cleanly on narrow viewports with `min-width: 0`.
  - Displays optional timezone hint (`UTC+8`) inline beside the title.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Renders title, subtitle, timezone, and `#controls` slot; SSR renders `.lk-range-header`.

## active-filter-bar

- **CSS primitives**: `.lk-filter-bar`, `.lk-filter-bar__prefix`, `.lk-filter-bar__chip`, `.lk-filter-bar__chip--brand`, `.lk-filter-bar__chip--danger`, `.lk-filter-bar__chip-label`, `.lk-filter-bar__chip-value`, `.lk-filter-bar__chip-code`, `.lk-filter-bar__chip-remove`, `.lk-filter-bar__clear`, `.lk-filter-bar__footnote`
- **Core modules**: `@linky/ui/core/lint`
- **Optional Vue wrapper**: `LkActiveFilterBar` (`#chip`, `#value`, `item.code`)
- **Native DOM** — `mountActiveFilterBar(host, { items, onRemove, onClear })` from `@linky/ui/dom/filters`. Each item supplies a unique `key`, a `label`, display strings in `value: string[]`, and `negated`. The caller owns the state and remounts after changes.
- **Invariants**:
  - Renders nothing when `items` is empty.
  - Chips are flat rectangular controls (`--lk-radius-control`, uniform 1px border) with zero status dot circles.
  - Negated filters default to `danger` tone with `排除` prefix; each remove button carries an explicit `aria-label`.
  - Supports optional monospace `item.code` without forced native `title`, plus `#chip` and `#value` slots.
  - Clear-all button defaults to visible when `items.length > 1`.
- **Redline rules**: `no-emoji`, `no-status-dot-pill`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Empty array renders null; brand and danger chip tones apply; remove emits item `key`; clear emits `clear`; monospace `code` omits native `title`; `#chip` and `#value` slots render; zero dot-pills present.

## stat-card

- **CSS primitives**: `.lk-stat-card`, `.lk-stat-card--dense`, `.lk-stat-card--compact`, `.lk-stat-card--embedded`, `.lk-stat-card--danger-active`, `.lk-stat-card__header`, `.lk-stat-card__label`, `.lk-stat-card__value-row`, `.lk-stat-card__value-row--wrap`, `.lk-stat-card__dot`, `.lk-stat-card__value`, `.lk-stat-card__value--md`, `.lk-stat-card__value--wrap`, `.lk-stat-card__value-extra`, `.lk-stat-card__value-tip`, `.lk-stat-card__delta`, `.lk-stat-card__subtext`, `.lk-stat-card__meta`, `.lk-stat-card__meta--inline`, `.lk-stat-card__meta--reserve`, `.lk-stat-card__tone--neutral`, `.lk-stat-card__tone--ok`, `.lk-stat-card__tone--warn`, `.lk-stat-card__tone--err`
- **Core modules**: `@linky/ui/core/fmt`
- **Optional Vue wrapper**: `LkStatCard`
- **Invariants**:
  - Numeric values and deltas render with `font-variant-numeric: tabular-nums` and configurable `--lk-stat-value-size` (`22px` default, `18px` compact).
  - Uniform 1px 4-side border on standalone cards (zero left-side thick accent borders); `embedded` removes card border/shadow/background; `surface="danger-active"` applies `--lk-err-border` and `--lk-err-soft`.
  - Supports `dense`, `compact`, `dot` (8px decorative indicator before value with `aria-hidden="true"`), `reserveMeta` (`min-height: 16px`), `wrapValue`, `inlineMeta`, and `#tooltip`, `#action`, `#label`, `#value`, `#value-extra`, `#value-tip`, `#delta`, `#subtext`, `#meta` slots.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-single-side-accent-border`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Renders `dense`/`compact`/`embedded`/`surface="danger-active"`/`dot`/`reserveMeta`/`wrapValue`/`inlineMeta` modifiers, tone classes, delta, and tooltip/value-extra/value-tip/meta slots; SSR outputs `.lk-stat-card`.

## info-tip

- **CSS primitives**: `.lk-info-tip`, `.lk-info-tip__trigger`, `.lk-info-tip__panel`, `.lk-info-tip__list`, `.lk-info-tip__text`
- **Core modules**: `@linky/ui/core/position`, `@linky/ui/core/overlay`
- **Optional Vue wrapper**: `LkInfoTip`
- **Invariants**:
  - Trigger is `span[role="button"]` (not nested `<button>`) so placement inside `<label>` stays valid HTML and never hijacks form label clicks; hover styling is gated under `@media (hover: hover)`.
  - Ordered point lists explicitly declare `list-style: decimal` with subtle marker ink; panel sizing uses `measureNaturalHeight` to avoid stale `maxHeight` clamping.
  - Shallow style equality and identical ref guards prevent recursive updates under stubbed `Teleport`.
  - Opens on click, hover (hover-capable pointers), Enter, or Space; positions via `computePopoverPosition` above active overlays (`getFloatingZIndex`).
  - Internal scroll events inside `.lk-info-tip__panel` MUST NOT trigger anchor repositioning.
  - `Escape` (guarded by `isImeComposing`) closes the tip, stops propagation so enclosing `LkDialog`/`LkDrawer` stays open, and restores focus to the trigger; `subscribeOverlayOpen` auto-dismisses when a new overlay opens.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Trigger is `SPAN[role="button"]` inside `<label>`; `points` renders `<ol><li>`; Escape isolates from `LkDialog` and restores focus; internal scroll does not call `getBoundingClientRect`; stubbed Teleport produces zero recursive update warnings; natural height avoids clamping; new overlay dismisses tip.

## refresh-button

- **CSS primitives**: `.lk-btn`, `.lk-btn--sm`, `.lk-btn--icon`, `.lk-refresh-btn`, `.lk-refresh-btn__label`, `.lk-icon--spin`
- **Core modules**: `@linky/ui/core/lint`
- **Optional Vue wrapper**: `LkRefreshButton`
- **Invariants**:
  - Rectangular control border radius (`--lk-radius-control`, `8px`); NEVER `rounded-full` or pill-shaped.
  - Uses inline SVG icon with `.lk-icon--spin` while busy, sets `disabled` and `aria-busy="true"`, and guards against re-entrant clicks while an async `task` promise is pending.
  - Wraps button text in `.lk-refresh-btn__label`, emits `busy-change` on busy transitions, and exposes `{ busy }` via `defineExpose`.
  - Always preserves an accessible `aria-label` (especially in `iconOnly` mode) and guards state updates after unmount.
- **Redline rules**: `no-rounded-full-refresh`, `no-emoji`, `no-pure-black`, `no-brand-hex-leak`
- **Required test assertions**: Pending `task` sets `disabled` + `aria-busy="true"` + `.lk-icon--spin`, emits `busy-change`, exposes `busy`, wraps label in `.lk-refresh-btn__label`, and ignores duplicate clicks; resolves cleanly back to enabled; rectangular radius.

## last-updated

- **CSS primitives**: `.lk-last-updated`, `.lk-last-updated--block`, `.lk-last-updated__label`, `.lk-last-updated__value`, `.lk-last-updated__empty`, `.lk-refresh-btn`
- **Core modules**: `@linky/ui/core/time`, `@linky/ui/core/clock`
- **Optional Vue wrapper**: `LkLastUpdated`
- **Invariants**:
  - Timestamps format in `Asia/Shanghai` (`+08:00`) using semantic `<time datetime="...">` with `tabular-nums`, `--lk-ink-3` readable contrast, and full formatted timestamp in `title` when `nativeTitle` is `true` (default; `nativeTitle: false` omits native `title`).
  - Supports `block` modifier (`.lk-last-updated--block`), optional `#default` slot, and SSR-safe `refreshMs` relative-age polling cleaned up on unmount (`refreshMs === 30000` subscribes to the reference-counted `subscribeRelativeClock` singleton from `@linky/ui/core/clock`; custom intervals keep an isolated timer).
  - `formatTimeDisplayModel` provides pure TS dual-timezone display modeling (local vs. business UTC+8 offset, injectable `localPartsFn` and `formatRelativeFn`).
  - Empty, null, or invalid values render explicit `emptyText` (default `尚未采集`) instead of `NaN` or blank space.
  - Built-in optional refresh action delegates to `LkRefreshButton` (`iconOnly`, `size="sm"`, `variant="ghost"`).
- **Redline rules**: `no-rounded-full-refresh`, `no-emoji`, `no-pure-black`, `no-brand-hex-leak`
- **Required test assertions**: Semantic `<time datetime>` renders with exact UTC+8 `title`; `refreshMs` updates relative age and clears on unmount; `block` modifier and `#default` slot render; null value renders `emptyText`; clicking embedded refresh emits `refresh`.

## async-overlay-dialog-drawer

- **CSS primitives**: `.lk-backdrop`, `.lk-dialog`, `.lk-dialog__header`, `.lk-dialog__title`, `.lk-dialog__body`, `.lk-dialog__footer`, `.lk-drawer`, `.lk-drawer--form`, `.lk-drawer--detail`, `.lk-drawer--wide`, `.lk-drawer--mobile-full`, `.lk-drawer__header`, `.lk-drawer__title`, `.lk-drawer__body`, `.lk-drawer__footer`, `.lk-drawer-backdrop`, `.lk-overlay-close`, `.lk-confirm__message`
- **Core modules**: `@linky/ui/core/overlay`
- **Optional Vue wrapper**: `LkDialog`, `LkConfirmDialog`, `LkDrawer`
- **Invariants**:
  - Registers on global overlay stack (`pushOverlay`/`popOverlay`/`isTopOverlay`), reference-counting `document.body.style.overflow = 'hidden'`.
  - Only the topmost overlay reacts to `Escape`; IME composition events (`isImeComposing`, i.e., `isComposing` or `keyCode === 229`) and `defaultPrevented` events are ignored.
  - Pass the size tier (`560`, `680`, or `880`) as `baseWidth`; the `640` default is only a fallback.
  - Stacked drawer width narrowing uses `computeStackedDrawerWidth(belowWidth, { baseWidth = 640, stackInset = 48, minWidth = 360 })`, capped by `baseWidth` and floored by `minWidth`.
  - Backdrop click closes only when pointerdown and click share the backdrop target within `BACKDROP_DRAG_THRESHOLD_PX` (`10px`).
  - `busy` (or `loading` on `LkConfirmDialog`) locks backdrop click, Escape, and hides the close button to prevent interrupting in-flight mutations.
  - Closing or unmounting releases stack entry, restores body scroll at depth `0`, and restores focus to the opener. Preserves consumer `aria-labelledby` when `#header` slot is used.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-single-side-accent-border`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Drag >10px and inside-to-backdrop clicks ignored; stacked drawer+dialog closes only dialog on Escape; unmount releases scroll lock; IME Escape ignored; `busy` locks all close paths; consumer `aria-labelledby` preserved.

## select

- **CSS primitives**: `.lk-select-host`, `.lk-select-host--block`, `.lk-select`, `.lk-select--sm`, `.lk-select__label`, `.lk-select__placeholder`, `.lk-select__caret`, `.lk-popover`, `.lk-option`, `.lk-option__label`, `.lk-option--active`, `.lk-option--selected`, `.lk-option--disabled`
- **Core modules**: `@linky/ui/core/position`, `@linky/ui/core/overlay`, `@linky/ui/core/select`
- **Optional Vue wrapper**: `LkSelect` (generic `modelValue`/`options`)
- **Invariants**:
  - Single-root `.lk-select-host` wrapper puts caller `class`/`style` on the host and forwards `id`, `aria-*`, and `data-*` onto the inner `button[role="combobox"]`.
  - Combobox exposes `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls`, and `aria-activedescendant`; panel uses `role="listbox"` with `role="option"` children.
  - Positions on open via `computePopoverPosition` with `matchWidth`, vertical auto-flip, `maxHeight`, and `getFloatingZIndex`. Ignores internal scroll events.
  - `ArrowDown`/`ArrowUp`/`Home`/`End` skip disabled options and wrap via `moveActiveOptionIndex`; `Enter`/`Space` select; `Tab` closes and restores focus; `Escape` isolates inside overlays and ignores IME composition.
  - Shared headless helpers in `@linky/ui/core/select` cover case-insensitive filtering (`filterSelectOptions`), multi-select toggling (`toggleMultiSelectValue`), `selectAllOptionValues` (enabled only, deduped), `invertOptionValues` (inverts ONLY visible non-disabled options; already-selected hidden/disabled options are preserved untouched), summary formatting (`formatMultiSelectSummary`), and clamped panel placement (`computeSelectPanelPosition`).
  - In-place `options` mutation clamps active index and clears stale `aria-activedescendant` when no options remain enabled; reactive `disabled` closes an open panel.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Attr splitting between host and trigger; disabled option click ignored; keyboard nav wraps skipping disabled; internal scroll ignored; Escape isolated inside `LkDialog`; in-place option mutation & unmount cleanup.

## filter-select

- **CSS primitives** — `.lk-select`, `.lk-filter-select`, `.lk-filter-select--control`, `.lk-filter-select--ghost`, `.lk-popover`, `.lk-filter-panel`, `.lk-filter-panel__actions`, `.lk-filter-panel__list`, `.lk-filter-panel__marker`, `.lk-filter-scrim`, `.lk-filter-icon`, `.lk-input`, `.lk-option`, `.lk-option--active`.
- **Core modules** — `@linky/ui/core/filters`, `@linky/ui/core/select`, `@linky/ui/core/form`, `@linky/ui/core/position`, `@linky/ui/core/overlay`.
- **Native DOM** — `mountFilterSelect(host, { label, options, value, variant?, searchable?, partialOptions?, onChange })` from `@linky/ui/dom/filters`. Pass a dimension name as `label`. The control shows 全部 plus the name. The ghost table header uses the name and a funnel.
- **Required behavior and tests**
  - `{ values: [], negated: false }` checks all candidates. Empty option keys are placeholders. Clearing or inverting all enters a temporary unchecked draft. Closing resolves it to all.
  - Rows or Enter pick one and close. Checkboxes or Space in the list edit the draft. Inversion flips `negated`. Search matches labels and hidden keywords. Bulk actions cover the full set. Set `partialOptions: true` to preserve explicit sets when candidates are incomplete.
  - Arrows, Home and End move the active option. Tab traverses panel controls and exits. Escape ignores IME composition and restores trigger focus. The body-mounted panel tracks scrolling, flips and clamps within the viewport. On mobile, the scrim consumes the dismissing click.
  - Emit a single changed value on close, with listeners already detached for synchronous remounts. Both native mounts return a disposer. Destroying a filter discards pending edits.
- **Redline rules** — `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`.

## row-actions-menu

- **CSS primitives**: `.lk-row-actions-host`, `.lk-popover`, `.lk-menu`, `.lk-menu__item`, `.lk-menu__item--active`, `.lk-menu__item--danger`, `.lk-menu__divider`
- **Core modules**: `@linky/ui/core/position`, `@linky/ui/core/overlay`
- **Optional Vue wrapper**: `LkRowActionsMenu`
- **Invariants**:
  - Single-root `.lk-row-actions-host` splits `class`/`style` onto host and remaining attrs onto trigger (`aria-haspopup="menu"`).
  - Panel renders `role="menu"` with `role="menuitem"` buttons and `role="separator"` dividers (skipping index `0`).
  - Danger items stay neutral ink at rest and show `--lk-err-soft` / `--lk-err` only on hover, focus-visible, or keyboard-active states (never permanent full-width red fill).
  - Keyboard navigation (`ArrowDown`/`ArrowUp`/`Home`/`End`/`Enter`/`Space`/`Tab`/`Escape`) skips disabled items, isolates Escape inside `LkDrawer`/`LkDialog`, and recovers focus cleanly to the menu panel on in-place `items` mutation.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Divider skipped at index 0; danger item neutral at rest; disabled item ignored; custom `#trigger` slot works; Escape isolated inside `LkDrawer`; mutation focus recovery and unmount cleanup.

## hover-tip

- **CSS primitives**: none. Style with `--lk-surface`, `--lk-border`, `--lk-radius-card`, `--lk-shadow-popover`.
- **Core modules**: `@linky/ui/core/charts` (`computeFloatingTooltipPosition`), `@linky/ui/core/overlay` (`getFloatingZIndex`)
- **Optional Vue wrapper**: none. Build it in the product.
- **Invariants**:
  - Read-only supplement of a few short lines. Interactive or structured content belongs in `info-tip`. Never use the native `title` attribute.
  - Stays closed when `text` is empty or when disabled. A tip that completes truncated text also stays closed when the trigger already shows the full text; a tip that adds new information (time conversion, disabled reason) always opens. Detect clipping by horizontal overflow, or by vertical overflow larger than half a line height, on the trigger, its descendants, and the nearest clipping ancestor.
  - Rendered in `document.body` with `role="tooltip"`; the trigger references it through `aria-describedby` only while open.
  - Centered above the trigger with a `6px` gap, flips below when there is no room, and stays `12px` away from the viewport edges. Position is measured before the tip becomes visible.
  - Maximum width `min(390px, calc(100vw - 24px))`; long text wraps and is never truncated. `pointer-events: none`.
  - Opens on `mouseenter` and closes on `mouseleave`. When the trigger is focusable it also opens on keyboard focus and closes on blur. Closes when it becomes disabled while open.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Fully visible text does not open; clipped text opens with the full string; flips below near the top edge; clamps at both side edges; disabling while open closes it.

## anchored-confirm

- **CSS primitives**: `.lk-btn`, `.lk-btn--ghost`, `.lk-btn--primary`
- **Core modules**: `@linky/ui/core/position`, `@linky/ui/core/overlay`
- **Optional Vue wrapper**: none. Build it in the product.
- **Invariants**:
  - For small inline actions whose consequence must be read first. Destructive actions use `LkConfirmDialog` / `async-overlay-dialog-drawer`. Contains no form fields.
  - `role="dialog"` labelled by its title, with a close button. Footer order is cancel, then confirm. The confirm button can be omitted when the action is unavailable and the body explains why.
  - Desktop: `340px` wide, right edge aligned to the trigger, `8px` gap, flips above when there is no room below, `16px` viewport gutter.
  - Mobile: spans the viewport minus `16px` on each side over a dimmed scrim. Tapping the scrim only closes the card and never reaches the content below.
  - Scrolling or resizing repositions the card and does not close it.
  - Closes on cancel, close button, outside pointerdown (desktop), scrim tap (mobile), and Escape. Escape ignores IME composition, does not close the enclosing drawer or dialog, and restores focus to the trigger.
  - While loading, the confirm button is disabled and shows a spinner.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Flips above near the bottom edge; scroll repositions without closing; scrim tap does not click through; Escape closes only the card inside a drawer; omitted confirm renders no footer.

## drawer-content

- **CSS primitives**: `.lk-drawer__header`, `.lk-drawer__title`, `.lk-drawer__body`, `.lk-drawer__footer`, `.lk-tabs`, `.lk-overlay-close`
- **Core modules**: `@linky/ui/core/overlay`
- **Optional Vue wrapper**: `LkDrawer` for the shell. Build sections, rows, and stats in the product.
- **Invariants**:
  - Header: optional badges, then a `15px` / `600` single-line truncated title, then an optional `11px` subtitle. Actions and the close button stay at the top right. Tabs sit inside the header so they stay fixed while the body scrolls.
  - Section: `--lk-surface` card with a uniform `1px` border and `14px` radius. Title is `13px` / `600`, an info tip follows the title, and the section action aligns right.
  - Danger section: `--lk-err-border` border and `--lk-err` title, placed last.
  - Row: `90px` fixed label in `11px` `--lk-ink-3`, value in `13px` `--lk-ink`, hairline between rows and none after the last. Long values wrap and are never truncated. IDs, keys, and endpoints use `--lk-font-mono`.
  - Stat: `--lk-canvas` block with an `11px` label and an `18px` (`15px` below `1024px`) `600` tabular value. Blocks in one row keep equal height even when a sub line is missing.
  - Footer: right-aligned buttons with an `8px` gap, primary last, plus `env(safe-area-inset-bottom)` padding below `1024px`.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-single-side-accent-border`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Long title truncates without pushing the close button out; long values wrap; tabs stay visible after scrolling the body; danger section renders last.

## button

- **CSS primitives**: `.lk-btn`, `.lk-btn--primary`, `.lk-btn--secondary`, `.lk-btn--ghost`, `.lk-btn--danger`, `.lk-btn--danger-ghost`, `.lk-btn--danger-quiet`, `.lk-btn--sm`, `.lk-btn--icon`, `.lk-spinner`
- **Core modules**: none
- **Optional Vue wrapper**: `LkButton`
- **Invariants**:
  - Native `<button>` with an explicit `type` (`button` unless it submits a form). Links that navigate stay `<a>`.
  - One `primary` per area. `ghost` text buttons use `--lk-primary-600`; `ghost` icon buttons stay neutral. `danger` appears only inside a confirmation; `danger-quiet` is the entry point for delete and void; `danger-ghost` is for remove icons inside rows.
  - Icon-only buttons require `aria-label`. Text buttons may lead with one `14px`-`16px` icon.
  - While loading: `disabled`, `aria-busy="true"`, and a leading `.lk-spinner`. Repeated clicks never submit twice.
  - Every variant keeps a `1px` border (transparent when invisible) so it matches the height of inputs in the same row.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Loading disables and sets `aria-busy`; icon button exposes `aria-label`; default `type` is `button`; ghost icon color stays neutral.

## input

- **CSS primitives**: `.lk-input`, `.lk-input--full`, `.lk-input--invalid`
- **Core modules**: `@linky/ui/core/form`
- **Optional Vue wrapper**: `LkInput`
- **Invariants**:
  - Every field has a visible label linked by `for` / `id`, or `aria-label` in toolbars. A placeholder never replaces the label.
  - Invalid state sets `aria-invalid="true"`, keeps the red border and ring while focused, and links the message with `aria-describedby`.
  - Non-credential fields spread `getNonCredentialInputAttrs`; credential fields declare a real `autocomplete` value.
  - Font size is `16px` below `640px` to stop iOS zoom.
  - Textarea reuses `.lk-input` with `height: auto`, a minimum of about three lines, `resize: vertical`, and `8px` vertical padding.
  - Secret fields are masked with an eye toggle inside the right edge. A stored secret is never sent back; use the placeholder to say that leaving it blank keeps it.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: `aria-invalid` keeps red styling on focus; non-credential attributes are present; secret toggle switches masking and its `aria-label`.

## badge

- **CSS primitives**: `.lk-badge`, `.lk-badge--brand`, `.lk-badge--neutral`, `.lk-badge--outline`, `.lk-badge--ok`, `.lk-badge--warn`, `.lk-badge--err`
- **Core modules**: none
- **Optional Vue wrapper**: `LkBadge`
- **Invariants**:
  - Always contains text. Never a dot, a pill radius, or color alone.
  - `ok`, `warn`, and `err` express state. `neutral`, `outline`, and `brand` express category.
  - One status badge per object. When several states apply, show the most urgent one.
  - Static element without click handlers. Never truncated; the neighboring name truncates instead.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-status-dot-pill`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Each tone maps to its class; no dot element is rendered; long names truncate while the badge stays complete.

## switch

- **CSS primitives**: `.lk-switch`, `.lk-switch__thumb`
- **Core modules**: none
- **Optional Vue wrapper**: `LkSwitch`
- **Invariants**:
  - Takes effect immediately. Settings that need a save button use a checkbox.
  - `button[role="switch"]` with `aria-checked` and an accessible name from `label`, `aria-label`, or `aria-labelledby`.
  - Disabled while the request is in flight. On failure it returns to the previous value and the reason is shown next to it.
  - Inside a clickable row, clicking the switch never triggers the row.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: `aria-checked` follows the value; disabled blocks changes; failure rolls back; row click is not triggered.

## notice

- **CSS primitives**: `.lk-notice`, `.lk-notice--info`, `.lk-notice--ok`, `.lk-notice--warn`, `.lk-notice--alert`, `.lk-notice--err`, `.lk-notice--soft`, `.lk-notice__title`, `.lk-notice__body`
- **Core modules**: none
- **Optional Vue wrapper**: `LkNotice`
- **Invariants**:
  - Sits next to the content it explains: inside the card that failed, or at the top of a form for errors that belong to no field. A page-level load failure is one line of red text under the page header with a retry action; use the notice when it needs more than one line.
  - `err` uses `role="alert"`; other tones use `role="status"`.
  - Short title plus one point per line. Load failures include a retry action. Never auto-dismisses.
  - Uniform `1px` border on four sides or none with `--soft`; never a side stripe.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-single-side-accent-border`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: `err` renders `role="alert"`; other tones render `role="status"`; title and body slots render.

## empty-state

- **CSS primitives**: `.lk-empty`, `.lk-empty--dashed`, `.lk-empty__icon`, `.lk-empty__title`, `.lk-empty__desc`, `.lk-empty__action`
- **Core modules**: none
- **Optional Vue wrapper**: `LkEmpty`
- **Invariants**:
  - Distinguishes nothing yet, nothing matching the filters, and load failure. A failure is never shown as empty.
  - No data offers the create action when the user may create. No match offers clearing the filters.
  - Inside a table it replaces the rows, keeps the header, and stays centered in the visible area while the table scrolls sideways.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Three cases render different copy; action slot renders; table header remains.

## pagination

- **CSS primitives**: `.lk-pagination`, `.lk-pagination__info`, `.lk-pagination__actions`, `.lk-pagination__page-size`, `.lk-pagination__size-select`, `.lk-pagination__jump`, `.lk-pagination__jump-label`, `.lk-pagination__jump-input`
- **Core modules**: `@linky/ui/core/overlay`
- **Optional Vue wrapper**: `LkPagination`
- **Invariants**:
  - `nav` with `aria-label`. Shows page, page count, page size, and total when known.
  - Previous and next are disabled at the ends. Unknown totals rely on `hasNext`.
  - Jump accepts positive integers only, clamps to the valid range, submits on Enter, and ignores IME composition.
  - Changing filters or page size returns to page 1. The old rows stay dimmed until the new page arrives.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Ends disable buttons; jump clamps and ignores invalid text; unknown total uses `hasNext`.

## copy-button

- **CSS primitives**: `.lk-copy-btn`, `.lk-btn--icon`
- **Core modules**: `@linky/ui/core/clipboard`
- **Optional Vue wrapper**: `LkCopyButton`
- **Invariants**:
  - Copies the complete original value even when the page shows a shortened one.
  - Success switches to a check icon and copied label for about `1.5s`, then resets. Failure is reported and never shown as success.
  - Icon-only mode updates `aria-label` with the state. Clicking never triggers the enclosing row or disclosure.
  - Timers are cleared on unmount; only the latest click controls the state.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Success label resets; failure emits `error`; unmount clears the timer; truncated display copies the full text.

## table-sort-button

- **CSS primitives**: `.lk-sort-btn`, `.lk-sort-btn--active`, `.lk-sort-btn--right`, `.lk-sort-btn--center`, `.lk-sort-btn--block`, `.lk-sort-btn--pill`
- **Core modules**: `@linky/ui/core/sort`
- **Optional Vue wrapper**: `LkTableSortButton`
- **Invariants**:
  - Two states after activation: first click applies the most useful direction for that column, the next click reverses it. Empty values stay last in both directions.
  - `th` carries `aria-sort`; the button label states the column and current direction.
  - Arrow sits after the text. Idle arrows are faint. The active column uses the primary color.
  - Sort arrows and the filter funnel are different icons and never replace each other.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: First click direction per column; second click reverses; `aria-sort` matches; label announces direction.

## toast

- **CSS primitives**: `.lk-toast-stack`, `.lk-toast`, `.lk-toast--card`, `.lk-toast--info`, `.lk-toast--ok`, `.lk-toast--warn`, `.lk-toast--err`, `.lk-toast__message`, `.lk-toast__close`
- **Core modules**: `@linky/ui/core/toast`
- **Optional Vue wrapper**: `LkToastHost`
- **Invariants**:
  - Only for results that have no place on the page, for example a background job that finished elsewhere. Saving shows inline text next to the button instead.
  - Never the only record of an error, and never contains a required action.
  - One host per app. The stack is bounded, duplicates merge through `dedupeKey`, and each toast can be closed.
  - `aria-live="polite"`; errors use `role="alert"`.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Bounded stack; dedupe; close button; `role="alert"` for errors.

## version-banner

- **CSS primitives**: `.lk-version-bar`, `.lk-version-bar__text`, `.lk-version-bar__actions`, `.lk-version-bar__action`, `.lk-version-bar__dismiss`
- **Core modules**: `@linky/ui/core/version`
- **Optional Vue wrapper**: `LkVersionBanner`
- **Invariants**:
  - Slim bar at the top of the page with a refresh action and a dismiss button. It never reloads by itself.
  - Copy depends on the role: administrators see the version, other users only see that an update is available.
  - Development versions and non-JSON manifests never trigger it.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Hidden without an update; dismiss hides it; refresh emits once; role changes the copy.

## table

- **CSS primitives**: `.lk-table-wrap`, `.lk-table`, `.lk-table--dense`, `.lk-table--reloading`
- **Core modules**: none
- **Optional Vue wrapper**: none. Build it in the product.
- **Invariants**:
  - Native `table` with `th[scope="col"]`. Header stays fixed at the top of the table's own scroll area, which only matters when the height is limited; short paginated tables scroll with the page. The wrapper scrolls sideways; the page never does.
  - Numeric columns align right with tabular figures; everything else aligns left. Header and cells share alignment and padding.
  - Reloading keeps the old rows at `50%` opacity with stable column widths and sets `aria-busy`. The loading row appears only when there is no data yet.
  - Clickable rows are focusable and open on Enter. Buttons, switches, links, and selected text inside a row never open it.
  - Column settings hide and reorder columns, keep at least one visible, offer a reset, and persist per browser. Hiding a column moves its header filter to the toolbar or clears it.
  - Bulk selection uses a header checkbox with an `indeterminate` state and shows selected and total counts.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Reload keeps rows and widths; Enter opens a row; inner controls do not; hidden column does not leave an invisible filter.

## choice-group

- **CSS primitives**: `.lk-btn`
- **Core modules**: none
- **Optional Vue wrapper**: none. Build it in the product.
- **Invariants**:
  - Option buttons suit two to five short choices in a form: bordered `--lk-radius-control` buttons, selected with `--lk-primary-600` border, `--lk-primary-50` background, and `--lk-primary-700` text.
  - Single choice uses `role="radiogroup"` with `role="radio"` and arrow keys, or native radios. Multiple choice uses native checkboxes with `accent-color: var(--lk-primary-600)`.
  - The whole label is clickable. The group has a visible label, and required groups carry the red asterisk.
  - When a required group is missing, outline each option of that row in red instead of drawing a box around the group.
  - Checkboxes express choices that are saved with the form. Immediate effects use the switch.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Arrow keys move the selection; label click toggles; missing choice outlines options and moves focus to the first one.

## file-upload

- **CSS primitives**: `.lk-btn`, `.lk-btn--secondary`
- **Core modules**: none
- **Optional Vue wrapper**: none. Build it in the product.
- **Invariants**:
  - A labelled native `input[type="file"]` stays keyboard reachable. The button says what to pick; after picking it offers replacing and removing, with the name truncated.
  - Dropping is optional and only reacts to files, not to dragged text or links. The drop area shows a dashed primary border on `--lk-primary-50` while dragging.
  - Validates type and size before uploading. Errors sit below the button as file name plus reason.
  - Several files upload one after another with a counter. One failure does not stop the rest, and files added meanwhile join the queue.
  - Remembers the target record when the file is picked, so switching records during the upload cannot attach it elsewhere.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Rejects wrong type and size; one failure continues the queue; dragging text does nothing; switching records keeps the target.

## code-block

- **CSS primitives**: `.lk-copy-btn`
- **Core modules**: `@linky/ui/core/clipboard`
- **Optional Vue wrapper**: none. Build it in the product.
- **Invariants**:
  - Collapsed by default behind a header with the label, line count, and copy button. Copying does not toggle it.
  - `11px` `--lk-font-mono` text on `--lk-canvas` with a uniform border. Wraps long lines and scrolls inside a bounded height; it never widens the page.
  - Very long single values are shortened for display with their size. Copy always returns the complete original.
  - Content is rendered as text, never as HTML.
  - Search inside the block highlights matches with previous and next. Escape clears a non-empty search before it closes the drawer.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: Copy returns the full text; HTML input renders as text; long lines do not overflow; Escape clears the search first.

## entity-card

- **CSS primitives**: `.lk-popover`
- **Core modules**: `@linky/ui/core/position`, `@linky/ui/core/overlay`
- **Optional Vue wrapper**: none. Build it in the product.
- **Invariants**:
  - Shows a summary of the user or object behind a name: identity, status, and a few key figures, plus an optional link to the full detail.
  - Mouse: opens after a short delay and stays open while the pointer is on the name or the card. Only one card is open at a time.
  - Touch: the first tap opens the card and does not open the row. The second tap runs the name action. Tapping elsewhere closes it.
  - Keyboard: opens on focus, closes on blur and Escape without closing the enclosing drawer.
  - Shows known data at once and fills in the rest. Missing live values render as a dash, never as zero. Deleted objects keep their last known name.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: One card at a time; first tap does not open the row; pointer can enter the card; Escape stays isolated; missing values show a dash.

## app-switcher

- **DOM**: `mountAppSwitcher(host, options)` from `@linky/ui/dom/app-switcher`. Returns a disposer that tears down listeners, overlay subscriptions, and DOM nodes.
- **CSS primitives**: `.lk-app-switcher-host`, `.lk-app-switcher__trigger-wrap`, `.lk-app-switcher__trigger`, `.lk-app-switcher__scrim`, `.lk-app-switcher__panel`, `.lk-app-switcher__search`, `.lk-app-switcher__search-icon`, `.lk-app-switcher__search-input`, `.lk-app-switcher__search-clear`, `.lk-app-switcher__body`, `.lk-app-switcher__group`, `.lk-app-switcher__group-title`, `.lk-app-switcher__grid`, `.lk-app-switcher__item`, `.lk-app-switcher__item--active`, `.lk-app-switcher__item--current`, `.lk-app-switcher__item-icon`, `.lk-app-switcher__item-icon--bare`, `.lk-app-switcher__item-text`, `.lk-app-switcher__item-name`, `.lk-app-switcher__item-host`, `.lk-app-switcher__item-ext`, `.lk-app-switcher__state`, `.lk-app-switcher__footer`, `.lk-app-switcher__footer-link`
- **Core modules**: `@linky/ui/core/app-switcher`, `@linky/ui/core/position`, `@linky/ui/core/overlay`, `@linky/ui/core/form`
- **Optional Vue wrapper**: `LkAppSwitcher` (supports `#trigger="{ open, toggle }"` and `#icon="{ item }"`, emits `select` and `open-change`)
- **Invariants**:
  - Trigger exposes `aria-haspopup="dialog"`, `aria-expanded`, and `aria-controls`; panel uses `role="dialog"` with `aria-label`.
  - All URLs pass `sanitizeAppSwitcherUrl` (`http:` / `https:` only). Structured SVG icon specs pass `sanitizeAppSwitcherIcon` (strict tag/attribute/paint/transform allowlist, max depth `3`, max nodes `32`) and render strictly as DOM nodes or VNodes with zero `innerHTML` or `v-html`.
  - Standalone brand/filled icons (explicit paint or solid fill without stroke, or `framed: false`) render frameless via `.lk-app-switcher__item-icon--bare` at `26px`; monochrome stroke icons, `framed: true`, and fallback icons keep the light frame at `18px`.
  - Multi-token case-insensitive filtering preserves group order, omits empty groups, and places unknown `groupId` entries under a fallback group.
  - Current-app matching checks explicit `currentAppId` first, then longest normalized `origin` + pathname prefix match, setting `aria-current="page"`.
  - Lazy loading via `createAppSwitcherLoader` deduplicates concurrent requests, enforces TTL memory/sessionStorage caching, validates JSON `content-type`, and exposes `force: true` retry on error.
  - `Escape` is captured with `isImeComposing` guard so enclosing overlays remain open and trigger focus is restored; outside clicks and mobile scrim dismiss cleanly; search input uses `16px` font below `640px` to prevent iOS zoom.
- **Redline rules**: `no-emoji`, `no-pure-black`, `no-single-side-accent-border`, `no-gradient-glow`, `no-brand-hex-leak`
- **Required test assertions**: URL and SVG sanitization reject unsafe inputs; longest-prefix current-app matching respects path boundaries; loader deduplicates, caches, and retries; DOM and Vue wrappers handle keyboard navigation, search filter, Escape isolation, outside click, SSR safety, and zero `innerHTML`/`v-html` injection.
