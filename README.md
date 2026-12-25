# @linky/ui

Shared design tokens, CSS primitives, and framework-agnostic utilities for Linky products.

- Zero runtime dependencies
- Pre-built `dist/` committed alongside source for zero-config GitHub tarball installs
- Flat light-mode palette: no gradients, no glow, no pure black, no status dots

## Install

```sh
bun add @linky/ui@github:Synflux-AI/linky-ui#v0.4.0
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

### 5. Pure TypeScript Core

```ts
import { LINKY_TOKENS } from '@linky/ui/tokens'
import { resolvePresetRange, cacheRatePct, pickSeriesColor } from '@linky/ui/core'

const range = resolvePresetRange('24h')
const rate = cacheRatePct(99_999, 100_000) // "99.99%"
const primary = LINKY_TOKENS.color.primary[600] // "#3e4ebc"
const series = pickSeriesColor(0) // "#3e4ebc"
```

## Subpath Exports

| Subpath | Target |
| --- | --- |
| `@linky/ui/tokens-neutral.css` | Brand-free neutral `:root` CSS custom properties (zero `#3e4ebc`, zero `--lk-primary-*`) |
| `@linky/ui/tokens.css` | Pure `:root` CSS custom properties (imports `tokens-neutral.css` + `--lk-primary-*`) |
| `@linky/ui/theme-neutral.css` | Brand-free Tailwind CSS v4 `@theme` bridge (zero `--color-primary-*`) |
| `@linky/ui/theme.css` | Full Tailwind CSS v4 `@theme` bridge |
| `@linky/ui/primitives.css` | Optional `.lk-card`, `.lk-btn` (incl. `danger-ghost`), `.lk-segmented` (horizontal scroll), `.lk-badge`, `.lk-input`, `.lk-select`, `.lk-popover`, `.lk-option`, `.lk-menu`, `.lk-table`, `.lk-notice`, `.lk-empty`, `.lk-tabs`, `.lk-pagination`, `.lk-sort-btn`, `.lk-switch`, `.lk-version-bar`, `.lk-dialog`, `.lk-drawer`, and `.lk-toast` classes (`:where()` low-specificity hover guards) |
| `@linky/ui/css` | Inlinable `TOKENS_NEUTRAL_CSS`, `TOKENS_CSS`, `PRIMITIVES_CSS`, `THEME_NEUTRAL_CSS`, and `THEME_CSS` string exports for Workers (zero `@import`) |
| `@linky/ui/vue` | Pre-compiled Vue 3 components (18 total: `LkButton` with `danger-ghost`, `LkBadge`, `LkInput`, `LkSwitch`, `LkSegmented`, `LkNotice`, `LkTabs`, `LkEmpty`, `LkPagination`, `LkCopyButton`, `LkTableSortButton`, `LkSelect`, `LkRowActionsMenu`, `LkDialog`/`LkDrawer` with `busy` close-lock, `LkConfirmDialog`, `LkToastHost`, `LkVersionBanner`) |
| `@linky/ui/vue.css` | Standalone Vue component styles (imports `primitives.css`, no global resets) |
| `@linky/ui/tokens` | `LINKY_TOKENS` JS mirror for Canvas / SVG / chart runtimes |
| `@linky/ui/core` | Barrel re-export of all core utilities |
| `@linky/ui/core/overlay` | Drawer/dialog stack, body scroll lock, backdrop click guard |
| `@linky/ui/core/time` | `Asia/Shanghai` (+08:00) parsing, formatting, presets, range validation |
| `@linky/ui/core/calendar` | Monday-first 6x7 month grid and two-click range picker state helper |
| `@linky/ui/core/palette-neutral` | Brand-free `ERROR_PALETTE`, `OTHER_COLOR`, `pickPaletteColor`, and `mapRankColors` |
| `@linky/ui/core/palette` | Chart series palette, warm error ramp, semantic color map |
| `@linky/ui/core/fmt` | USD cost, compact count/token formatting, floored cache hit rate |
| `@linky/ui/core/no-emoji` | Regexes and scanner for disallowing emoji and UI dingbat glyphs |
| `@linky/ui/core/version` | Version manifest polling (banner short-circuit & JSON content-type guard), role-aware upgrade copy, and chunk error recovery (`canReload`, `requireStorageLock`, `onReloadBlocked`) |
| `@linky/ui/core/toast` | Bounded toast notification store with injectable timers |
| `@linky/ui/core/position` | Clamped popover/menu positioning with vertical auto-flip and `maxHeight` |
| `@linky/ui/core/sort` | Three-state sort cycle (`desc -> asc -> none`) and direction helper |
| `@linky/ui/core/clipboard` | SSR-safe clipboard copy helper with `execCommand('copy')` fallback |

## Development

```sh
bun install --frozen-lockfile
bun run check
git diff --exit-code dist/
```

`dist/` is committed to the repository and verified by CI. Always run `bun run check` and commit updated `dist/` artifacts whenever `src/` changes.
