# @linky/ui Agent-Native Contracts

Concise, machine-verified assembly contracts for `@linky/ui` v0.7.2. Every selector, core module specifier, Vue wrapper name, and redline rule referenced in `contracts/*.md` is mirrored in `@linky/ui/contracts` and checked against built `dist/` outputs by `test/contracts.test.ts`.

## Architecture (4 Core Layers + Optional Vue 3 Wrappers)

1. **CSS Primitives & Tokens** — Framework-agnostic light-mode tokens and opt-in `.lk-*` classes with zero global element resets (`@linky/ui/tokens-neutral.css`, `@linky/ui/primitives-neutral.css`, `@linky/ui/theme-neutral.css`, `@linky/ui/css`, plus Linky brand defaults `tokens.css` / `primitives.css` / `theme.css`).
2. **Pure TypeScript Core** — Zero-dependency, zero-Node-built-in headless engines under `@linky/ui/core/*` (`overlay`, `time`, `clock`, `calendar`, `time-range`, `compare-switch`, `select`, `filters`, `position`, `sort`, `clipboard`, `toast`, `version`, `fmt`, `no-emoji`, `palette-neutral`, `palette`, `request-gate`, `form`, `charts`).
3. **Deterministic Redline Lint Guard** — Pure TS scanner (`@linky/ui/core/lint`) runnable in any Vue, React, HTML, CSS, or Worker CI pipeline with inline/next-line/block escape hatches (`linky-ui-lint-ignore`, `linky-ui-lint-ignore-next-line`, `linky-ui-lint-ignore-start` / `end`).
4. **Agent Assembly Contracts** — High-density specs (`contracts/controls.md`, `contracts/charts.md`) and typed registry (`@linky/ui/contracts`: `LINKY_UI_CONTRACTS`, `getUiContract`) verified against `dist/` to prevent drift.
5. **Optional Vue 3 Wrappers** — Pre-compiled `defineComponent` + `h()` adapters (`@linky/ui/vue`, `@linky/ui/vue/charts`) with optional peer dependency `vue >= 3.5.0` and standalone styles (`vue.css` / `vue-neutral.css`).

## Framework Assembly Rules

### Vue 3 (Tailwind v4 or Standalone)

- Import `@linky/ui/vue.css` (or `@linky/ui/vue-neutral.css` for custom-brand apps); if using Tailwind v4, import `tailwindcss` first, then `@linky/ui/theme.css` (or `theme-neutral.css`), then `vue.css` (or `vue-neutral.css`).
- Import components from `@linky/ui/vue` (or chart-only barrel `@linky/ui/vue/charts`) and pure logic from `@linky/ui/core/*`.
- Do not override `.lk-*` hover guards with higher-specificity `:hover:not(...)` rules; keep `:hover` rules inside `@media (hover: hover)` for touch ergonomics.

### React 19 (Headless Assembly)

- Do not install `vue`. Pair `@linky/ui/primitives.css` (or `primitives-neutral.css`, or `theme-neutral.css` with Tailwind v4) with `@linky/ui/core/*`.
- Bind ARIA roles, keyboard navigation, Escape isolation, focus restoration, and `useEffect` teardown directly per the invariants in `contracts/controls.md` and `contracts/charts.md`.
- Render charts as pure SVG driven by `@linky/ui/core/charts` geometry helpers (`buildBubbleScales`, `computeStackedBarLayout`, `computeAvailabilityLayout`, `computeWaterfallLayout`, `computeTimelineLayout`, `computeSparklinePath`). Zero `chart.js`.

### Pure Cloudflare Workers (`<style nonce="...">`)

- Bundle `@linky/ui/dom/filters` into the external browser script. Call each disposer before replacing its host. See [filter-select](controls.md#filter-select) and [active-filter-bar](controls.md#active-filter-bar).
- Import inlinable, `@import`-free strings from `@linky/ui/css` (`TOKENS_NEUTRAL_CSS`, `TOKENS_CSS`, `PRIMITIVES_NEUTRAL_CSS`, `PRIMITIVES_CSS`, `THEME_NEUTRAL_CSS`, `THEME_CSS`). Zero runtime `node:fs`.
- Emit `<style nonce="${nonce}">${TOKENS_NEUTRAL_CSS}\n${PRIMITIVES_NEUTRAL_CSS}</style>` (or Linky brand equivalents) and render semantic HTML using `.lk-*` classes.
- Reuse `@linky/ui/core/time`, `@linky/ui/core/fmt`, `@linky/ui/core/version`, and `@linky/ui/core/charts` directly inside Workers for SSR HTML/SVG generation.

## Multi-Brand Neutral Entry Rules

Non-Linky or custom-brand surfaces MUST import neutral entries only and supply their own `--lk-primary-*` scale:

- CSS: `@linky/ui/tokens-neutral.css`, `@linky/ui/theme-neutral.css`, `@linky/ui/primitives-neutral.css`, `@linky/ui/vue-neutral.css`.
- Inlined Workers CSS: `TOKENS_NEUTRAL_CSS`, `PRIMITIVES_NEUTRAL_CSS`, `THEME_NEUTRAL_CSS`.
- Palettes: `@linky/ui/core/palette-neutral` (`ERROR_PALETTE`, `OTHER_COLOR`, `pickPaletteColor`, `mapRankColors`).
- Lint: run `lintUiFiles(files, { multiBrand: true })` so `no-brand-hex-leak` rejects hardcoded Linky primary hexes and non-neutral `@linky/ui/*.css` imports.

## Mandatory CI Verification

1. Run `lintUiFiles` from `@linky/ui/core/lint` (zero unexpected violations across `.vue`, `.tsx`, `.jsx`, `.ts`, `.js`, `.html`, `.css`).
2. Verify all 7 redline rules are respected: `no-emoji`, `no-pure-black`, `no-single-side-accent-border`, `no-rounded-full-refresh`, `no-status-dot-pill`, `no-gradient-glow`, and `no-brand-hex-leak` (when `multiBrand: true`).
3. Keep `dist/` free of Node built-in imports (`node:fs`, `node:path`, etc.) and free of `chart.js`.
4. Verify zero runtime `dependencies` in `package.json`, and run `bun run check && git diff --exit-code dist/` before opening a PR.
5. Verify contract registry parity against built `dist/` CSS selectors, exports, and Vue components (`test/contracts.test.ts`).
