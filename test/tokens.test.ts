import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, expect, it } from 'bun:test'
import {
  PRIMITIVES_CSS,
  PRIMITIVES_NEUTRAL_CSS,
  THEME_CSS,
  THEME_NEUTRAL_CSS,
  TOKENS_CSS,
  TOKENS_NEUTRAL_CSS,
} from '../dist/tokens/css.js'
import { findDisallowedEmoji } from '../src/core/noEmoji.js'
import { LINKY_TOKENS } from '../src/tokens/index.js'

const tokensDir = join(process.cwd(), 'src', 'tokens')
const vueDir = join(process.cwd(), 'src', 'vue')
const tokensNeutralCss = readFileSync(join(tokensDir, 'tokens-neutral.css'), 'utf8')
const tokensCss = readFileSync(join(tokensDir, 'tokens.css'), 'utf8')
const themeNeutralCss = readFileSync(join(tokensDir, 'theme-neutral.css'), 'utf8')
const themeCss = readFileSync(join(tokensDir, 'theme.css'), 'utf8')
const primitivesCoreCss = readFileSync(join(tokensDir, '_primitives-core.css'), 'utf8')
const primitivesCss = readFileSync(join(tokensDir, 'primitives.css'), 'utf8')
const primitivesNeutralCss = readFileSync(join(tokensDir, 'primitives-neutral.css'), 'utf8')
const vueCoreCss = readFileSync(join(vueDir, '_vue-core.css'), 'utf8')
const vueCss = readFileSync(join(vueDir, 'vue.css'), 'utf8')
const vueNeutralCss = readFileSync(join(vueDir, 'vue-neutral.css'), 'utf8')

const BRAND_PRIMARY_HEXES = [
  '#f0f1fa',
  '#dee1f4',
  '#bdc3e8',
  '#979fdb',
  '#6c78cc',
  '#4f5ec2',
  '#3e4ebc',
  '#3745a6',
  '#313d90',
  '#293378',
  '#20275a',
]
const BRAND_HEX_RE = new RegExp(`(?:${BRAND_PRIMARY_HEXES.join('|')})(?![0-9a-f])`, 'i')

function resolveCssImports(filePath: string, seen = new Set<string>()): { css: string; files: string[] } {
  const abs = resolve(filePath)
  if (seen.has(abs)) throw new Error(`Circular CSS import: ${abs}`)
  seen.add(abs)
  const content = readFileSync(abs, 'utf8').replace(/\r\n/g, '\n')
  const files = [abs]
  const css = content.replace(/^\s*@import\s+['"]([^'"]+)['"];\s*\n*/gm, (_m, target: string) => {
    const child = resolveCssImports(join(dirname(abs), target), new Set(seen))
    files.push(...child.files)
    return `${child.css.trimEnd()}\n\n`
  })
  return { css, files }
}

function parseCssVars(css: string): Record<string, string> {
  const vars: Record<string, string> = {}
  const re = /(--lk-[a-z0-9-]+)\s*:\s*([^;]+);/g
  let match: RegExpExecArray | null
  while ((match = re.exec(css)) !== null) {
    const key = match[1]
    const value = match[2]?.trim()
    if (key && value) vars[key] = value
  }
  return vars
}

describe('tokens CSS and JS sync', () => {
  it('keeps LINKY_TOKENS in exact 1-to-1 sync with tokens CSS', () => {
    const cssVars = parseCssVars(`${tokensNeutralCss}\n${tokensCss}`)
    const inlinedVars = parseCssVars(TOKENS_CSS)
    const jsVars: Record<string, string> = {
      '--lk-canvas': LINKY_TOKENS.color.canvas,
      '--lk-surface': LINKY_TOKENS.color.surface,
      '--lk-surface-muted': LINKY_TOKENS.color.surfaceMuted,
      '--lk-surface-subtle': LINKY_TOKENS.color.surfaceSubtle,
      '--lk-border': LINKY_TOKENS.color.border,
      '--lk-border-strong': LINKY_TOKENS.color.borderStrong,
      '--lk-ink-strong': LINKY_TOKENS.color.inkStrong,
      '--lk-ink': LINKY_TOKENS.color.ink,
      '--lk-ink-2': LINKY_TOKENS.color.ink2,
      '--lk-ink-3': LINKY_TOKENS.color.ink3,
      '--lk-ink-4': LINKY_TOKENS.color.ink4,
      '--lk-primary-50': LINKY_TOKENS.color.primary[50],
      '--lk-primary-100': LINKY_TOKENS.color.primary[100],
      '--lk-primary-200': LINKY_TOKENS.color.primary[200],
      '--lk-primary-300': LINKY_TOKENS.color.primary[300],
      '--lk-primary-400': LINKY_TOKENS.color.primary[400],
      '--lk-primary-500': LINKY_TOKENS.color.primary[500],
      '--lk-primary-600': LINKY_TOKENS.color.primary[600],
      '--lk-primary-700': LINKY_TOKENS.color.primary[700],
      '--lk-primary-800': LINKY_TOKENS.color.primary[800],
      '--lk-primary-900': LINKY_TOKENS.color.primary[900],
      '--lk-primary-950': LINKY_TOKENS.color.primary[950],
      '--lk-ok': LINKY_TOKENS.color.ok,
      '--lk-ok-soft': LINKY_TOKENS.color.okSoft,
      '--lk-ok-border': LINKY_TOKENS.color.okBorder,
      '--lk-warn': LINKY_TOKENS.color.warn,
      '--lk-warn-soft': LINKY_TOKENS.color.warnSoft,
      '--lk-warn-border': LINKY_TOKENS.color.warnBorder,
      '--lk-alert': LINKY_TOKENS.color.alert,
      '--lk-alert-soft': LINKY_TOKENS.color.alertSoft,
      '--lk-alert-border': LINKY_TOKENS.color.alertBorder,
      '--lk-err': LINKY_TOKENS.color.err,
      '--lk-err-strong': LINKY_TOKENS.color.errStrong,
      '--lk-err-soft': LINKY_TOKENS.color.errSoft,
      '--lk-err-border': LINKY_TOKENS.color.errBorder,
      '--lk-font-sans': LINKY_TOKENS.font.sans,
      '--lk-font-mono': LINKY_TOKENS.font.mono,
      '--lk-control-h': LINKY_TOKENS.size.controlH,
      '--lk-control-h-sm': LINKY_TOKENS.size.controlHSm,
      '--lk-badge-h': LINKY_TOKENS.size.badgeH,
      '--lk-radius-xs': LINKY_TOKENS.radius.xs,
      '--lk-radius-item': LINKY_TOKENS.radius.item,
      '--lk-radius-control': LINKY_TOKENS.radius.control,
      '--lk-radius-card': LINKY_TOKENS.radius.card,
      '--lk-radius-dialog': LINKY_TOKENS.radius.dialog,
      '--lk-shadow-segment': LINKY_TOKENS.shadow.segment,
      '--lk-shadow-card': LINKY_TOKENS.shadow.card,
      '--lk-shadow-popover': LINKY_TOKENS.shadow.popover,
      '--lk-shadow-modal': LINKY_TOKENS.shadow.modal,
    }

    expect(Object.keys(cssVars).sort()).toEqual(Object.keys(jsVars).sort())
    expect(cssVars).toEqual(jsVars)
    expect(inlinedVars).toEqual(jsVars)
  })

  it('enforces visual redlines across all CSS files', () => {
    const files = [
      { name: 'tokens-neutral.css', content: tokensNeutralCss },
      { name: 'tokens.css', content: tokensCss },
      { name: 'theme-neutral.css', content: themeNeutralCss },
      { name: 'theme.css', content: themeCss },
      { name: '_primitives-core.css', content: primitivesCoreCss },
      { name: 'primitives.css', content: primitivesCss },
      { name: 'primitives-neutral.css', content: primitivesNeutralCss },
      { name: '_vue-core.css', content: vueCoreCss },
      { name: 'vue.css', content: vueCss },
      { name: 'vue-neutral.css', content: vueNeutralCss },
    ]
    for (const file of files) {
      expect(file.content).not.toMatch(/#000(?:000)?(?![0-9a-f])/i)
      expect(file.content).not.toMatch(/gradient/i)
      expect(file.content).not.toMatch(/prefers-color-scheme\s*:\s*dark|\.dark\b|data-theme\s*=\s*["']dark["']/i)
    }
  })

  it('imports tokens properly in CSS files with no global resets', () => {
    expect(tokensCss).toContain("@import './tokens-neutral.css';")
    expect(themeNeutralCss.trimStart().startsWith("@import './tokens-neutral.css';")).toBe(true)
    expect(themeCss.trimStart().startsWith("@import './tokens.css';")).toBe(true)
    expect(primitivesCss.trimStart().startsWith("@import './tokens.css';")).toBe(true)
    expect(primitivesCss).toContain("@import './_primitives-core.css';")
    expect(primitivesNeutralCss.trimStart().startsWith("@import './tokens-neutral.css';")).toBe(true)
    expect(primitivesNeutralCss).toContain("@import './_primitives-core.css';")
    expect(vueCss.trimStart().startsWith("@import '../tokens/primitives.css';")).toBe(true)
    expect(vueCss).toContain("@import './_vue-core.css';")
    expect(vueNeutralCss.trimStart().startsWith("@import '../tokens/primitives-neutral.css';")).toBe(true)
    expect(vueNeutralCss).toContain("@import './_vue-core.css';")

    const withoutCommentsAndKeyframes = primitivesCoreCss
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/@keyframes\s+[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
    const selectorMatches = Array.from(withoutCommentsAndKeyframes.matchAll(/([^{}]+)\{/g))
    for (const match of selectorMatches) {
      const prelude = (match[1] ?? '').trim()
      if (!prelude || prelude.startsWith('@')) continue
      for (const selector of prelude.split(',')) {
        const trimmed = selector.trim()
        expect(trimmed.startsWith('.lk-')).toBe(true)
      }
    }

    expect(primitivesCoreCss).toMatch(/@media\s*\(max-width:\s*639px\)\s*\{[\s\S]*?\.lk-input[\s\S]*?font-size:\s*16px/)
  })

  it('exports LF-normalized inline CSS strings without @import or brand leaks in neutral outputs', () => {
    expect(TOKENS_NEUTRAL_CSS).toBe(tokensNeutralCss.replace(/\r\n/g, '\n'))
    expect(TOKENS_CSS).toContain(tokensNeutralCss.replace(/\r\n/g, '\n').trimEnd())
    expect(TOKENS_CSS).toContain('--lk-primary-600: #3e4ebc;')
    expect(PRIMITIVES_CSS).toBe(primitivesCoreCss.replace(/\r\n/g, '\n'))
    expect(PRIMITIVES_NEUTRAL_CSS).toContain(tokensNeutralCss.replace(/\r\n/g, '\n').trimEnd())
    expect(PRIMITIVES_NEUTRAL_CSS).toContain(primitivesCoreCss.replace(/\r\n/g, '\n').trimEnd())
    expect(THEME_NEUTRAL_CSS).toContain('@theme')
    expect(THEME_NEUTRAL_CSS).toContain('--lk-canvas: #f8fafc;')
    expect(THEME_CSS).toContain('@theme')
    expect(THEME_CSS).toContain('--color-primary-600: var(--lk-primary-600);')
    for (const css of [
      TOKENS_NEUTRAL_CSS,
      TOKENS_CSS,
      PRIMITIVES_CSS,
      PRIMITIVES_NEUTRAL_CSS,
      THEME_NEUTRAL_CSS,
      THEME_CSS,
    ]) {
      expect(css).not.toMatch(/@import\b/i)
    }
    expect(PRIMITIVES_CSS).toContain('.lk-card')
    expect(PRIMITIVES_CSS).toContain('.lk-pagination')
    expect(PRIMITIVES_CSS).toContain('.lk-sort-btn')

    const distTokensNeutral = readFileSync(join(process.cwd(), 'dist', 'tokens', 'tokens-neutral.css'), 'utf8')
    const distThemeNeutral = readFileSync(join(process.cwd(), 'dist', 'tokens', 'theme-neutral.css'), 'utf8')
    const distPrimitivesNeutral = resolveCssImports(join(process.cwd(), 'dist', 'tokens', 'primitives-neutral.css'))
    const distVueNeutral = resolveCssImports(join(process.cwd(), 'dist', 'vue', 'vue-neutral.css'))

    for (const resolved of [distPrimitivesNeutral, distVueNeutral]) {
      for (const file of resolved.files) {
        expect(file).not.toMatch(/[\\/](?:tokens|primitives)\.css$/)
      }
      expect(resolved.css).not.toMatch(/@import\b/i)
      expect(resolved.css).not.toMatch(BRAND_HEX_RE)
    }

    for (const neutral of [
      distTokensNeutral,
      distThemeNeutral,
      TOKENS_NEUTRAL_CSS,
      THEME_NEUTRAL_CSS,
      PRIMITIVES_NEUTRAL_CSS,
      PRIMITIVES_CSS,
      primitivesCoreCss,
      vueCoreCss,
    ]) {
      expect(neutral).not.toMatch(BRAND_HEX_RE)
    }
    for (const tokenNeutral of [distTokensNeutral, distThemeNeutral, TOKENS_NEUTRAL_CSS, THEME_NEUTRAL_CSS]) {
      expect(tokenNeutral).not.toMatch(/primary-/i)
    }
  })

  it('uses :where() hover guards, danger-ghost ordering, and scrollable segmented controls', () => {
    expect(primitivesCoreCss).not.toMatch(/:hover:not\(/i)
    for (const sel of [
      '.lk-btn--icon',
      '.lk-btn--primary',
      '.lk-btn--secondary',
      '.lk-btn--ghost',
      '.lk-btn--danger',
      '.lk-btn--danger-ghost',
      '.lk-segmented__item',
      '.lk-tabs__item',
      '.lk-sort-btn',
      '.lk-sort-btn--active',
      '.lk-select',
      '.lk-menu__item',
      '.lk-menu__item--danger',
    ]) {
      expect(primitivesCoreCss).toContain(`${sel}:hover:where(:not(:disabled):not([aria-disabled='true']))`)
    }
    for (const sel of ['.lk-option', '.lk-option--selected']) {
      expect(primitivesCoreCss).toContain(`${sel}:hover:where(:not(.lk-option--disabled):not([aria-disabled='true']))`)
    }
    for (const sel of ['.lk-input', '.lk-version-bar__action', '.lk-version-bar__dismiss']) {
      expect(primitivesCoreCss).toContain(`${sel}:hover:where(:not(:disabled))`)
    }

    const menuActiveIdx = primitivesCoreCss.search(/\.lk-menu__item--active:where/)
    const menuDangerIdx = primitivesCoreCss.search(/\.lk-menu__item--danger\s*\{/)
    expect(menuDangerIdx).toBeGreaterThan(menuActiveIdx)
    const menuDangerRest = primitivesCoreCss.match(/\.lk-menu__item--danger\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(menuDangerRest).toContain('color: var(--lk-ink)')
    expect(menuDangerRest).not.toContain('var(--lk-err)')
    const menuDangerActive = primitivesCoreCss.match(/\.lk-menu__item--danger:hover[^{]*\{([^}]*)\}/)?.[1] ?? ''
    expect(menuDangerActive).toContain('background: var(--lk-err-soft)')
    expect(menuDangerActive).toContain('color: var(--lk-err)')

    const iconIdx = primitivesCoreCss.search(/\.lk-btn--icon\s*\{/)
    const dangerGhostIdx = primitivesCoreCss.search(/\.lk-btn--danger-ghost\s*\{/)
    expect(dangerGhostIdx).toBeGreaterThan(iconIdx)
    const dangerGhostBlock = primitivesCoreCss.match(/\.lk-btn--danger-ghost\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(dangerGhostBlock).toContain('color: var(--lk-ink-3)')
    expect(primitivesCoreCss).toContain(".lk-btn--danger-ghost:focus-visible:where(:not(:disabled):not([aria-disabled='true']))")

    const segmentedBlock = primitivesCoreCss.match(/\.lk-segmented\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(segmentedBlock).toContain('max-width: 100%')
    expect(segmentedBlock).toContain('overflow-x: auto')
    expect(segmentedBlock).toContain('scrollbar-width: none')
    expect(segmentedBlock).toContain('padding: 2px')
    expect(segmentedBlock).toContain('height: var(--lk-control-h)')
    expect(primitivesCoreCss).toMatch(/\.lk-segmented::-webkit-scrollbar\s*\{\s*display:\s*none;\s*\}/)
    const segItemBlock = primitivesCoreCss.match(/\.lk-segmented__item\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(segItemBlock).toContain('flex-shrink: 0')
    // Items must keep fitting the bordered track when a product overrides only --lk-control-h.
    expect(segmentedBlock).toContain('border: 1px solid var(--lk-border)')
    expect(segItemBlock).toContain('height: calc(var(--lk-control-h) - 6px)')
    const segActiveBlock = primitivesCoreCss.match(/\n\.lk-segmented__item\[data-active='true'\]\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(segActiveBlock).toContain('background: var(--lk-primary-600)')
    expect(segActiveBlock).toContain('color: var(--lk-surface)')

    const ghostBlock = primitivesCoreCss.match(/\.lk-btn--ghost\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(ghostBlock).toContain('color: var(--lk-primary-600)')
    const ghostIconBlock = primitivesCoreCss.match(/\.lk-btn--ghost:where\(\.lk-btn--icon\)\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(ghostIconBlock).toContain('color: var(--lk-ink-2)')

    const tabsBlock = primitivesCoreCss.match(/\.lk-tabs\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(tabsBlock).toContain('overflow-y: hidden')

    const refreshBlock = primitivesCoreCss.match(/\.lk-refresh-btn\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(refreshBlock).toContain('border-radius: var(--lk-radius-control)')
    expect(refreshBlock).not.toMatch(/9999px|50%|rounded-full/)

    // Compare switch hover expansion must be gated on @media (hover: hover) while focus-visible stays outside
    const hoverMediaMatch = primitivesCoreCss.match(/@media\s*\(hover:\s*hover\)\s*\{([\s\S]*?)\n\}/)
    expect(hoverMediaMatch).not.toBeNull()
    const hoverMediaBody = hoverMediaMatch?.[1] ?? ''
    expect(hoverMediaBody).toContain('.lk-compare-switch:hover:where(')
    const outsideHoverMedia = primitivesCoreCss.replace(hoverMediaMatch?.[0] ?? '', '')
    expect(outsideHoverMedia).not.toContain('.lk-compare-switch:hover')
    expect(outsideHoverMedia).toContain('.lk-compare-switch:focus-visible:where(')

    // Chart hover-only rules must also live inside @media (hover: hover)
    const allHoverMedia = Array.from(primitivesCoreCss.matchAll(/@media\s*\(hover:\s*hover\)\s*\{([\s\S]*?)\n\}/g))
    const allHoverBody = allHoverMedia.map((m) => m[1] ?? '').join('\n')
    const outsideAllHover = allHoverMedia.reduce((acc, m) => acc.replace(m[0], ''), primitivesCoreCss)
    for (const sel of [
      '.lk-segmented__item--danger:hover:where(',
      '.lk-btn--danger-quiet:hover:where(',
      '.lk-sort-btn--pill:hover:where(',
      '.lk-toast__close:hover:where(',
      '.lk-info-tip__trigger:hover:where(',
      '.lk-chart-bubble__action:hover:where(',
      '.lk-chart-bubble__node:hover',
      '.lk-chart-legend__item:hover:where(',
      '.lk-chart-avail__bar:hover',
      '.lk-chart-timeline__seg:hover',
    ]) {
      expect(allHoverBody).toContain(sel)
    }
    expect(outsideAllHover).not.toMatch(/\.lk-chart-[a-z0-9_-]*:hover\b/)
    expect(outsideAllHover).not.toContain('.lk-info-tip__trigger:hover')
    expect(outsideAllHover).not.toContain('.lk-segmented__item--danger:hover')
    expect(outsideAllHover).not.toContain('.lk-btn--danger-quiet:hover')
    expect(outsideAllHover).not.toContain('.lk-toast__close:hover')
    expect(outsideAllHover).not.toContain('.lk-sort-btn--pill:hover')

    const compareOptBlock = primitivesCoreCss.match(/\.lk-compare-switch__option\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(compareOptBlock).toContain('overflow: hidden')
    expect(compareOptBlock).toContain('text-overflow: ellipsis')

    const mobileFillItemBlock = primitivesCoreCss.match(/\.lk-segmented--mobile-fill\s+\.lk-segmented__item\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(mobileFillItemBlock).toContain('overflow: hidden')
    expect(mobileFillItemBlock).toContain('text-overflow: ellipsis')
  })

  it('contains zero node built-in imports across dist/ and resolves all package.json exports', () => {
    const distRoot = join(process.cwd(), 'dist')
    const offenders: string[] = []
    for (const rel of readdirSync(distRoot, { recursive: true }) as string[]) {
      if (!/\.(js|d\.ts)$/.test(rel)) continue
      const content = readFileSync(join(distRoot, rel), 'utf8')
      if (/(?:from|import|require)\s*\(?['"](?:node:)?(?:fs|path|os|crypto|child_process|http|https|stream|buffer|util|url)['"]/.test(content)) {
        offenders.push(rel)
      }
    }
    expect(offenders).toEqual([])

    const pkg = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8')) as {
      exports: Record<string, string | Record<string, string>>
      dependencies?: Record<string, string>
    }
    expect(pkg.dependencies).toBeUndefined()
    const missing: string[] = []
    for (const [subpath, target] of Object.entries(pkg.exports)) {
      const paths = typeof target === 'string' ? [target] : Object.values(target)
      for (const rel of paths) {
        if (rel.includes('*')) {
          const prefixDir = rel.slice(0, rel.indexOf('*'))
          const dirPath = join(process.cwd(), prefixDir)
          if (!existsSync(dirPath) || readdirSync(dirPath).length === 0) {
            missing.push(`${subpath} -> ${rel}`)
          }
        } else if (!existsSync(join(process.cwd(), rel))) {
          missing.push(`${subpath} -> ${rel}`)
        }
      }
    }
    expect(missing).toEqual([])

    // Built chart engines and pure-SVG chart components must stay brand-free with zero chart.js dependency
    const chartDistFiles = [
      ...readdirSync(join(distRoot, 'core', 'charts')).map((f) => join('core', 'charts', f)),
      'vue/charts.js',
      'vue/charts.d.ts',
      'vue/_chartTooltip.js',
      'vue/_chartTooltip.d.ts',
      'vue/LkBubbleChart.js',
      'vue/LkBubbleChart.d.ts',
      'vue/LkStackedBarChart.js',
      'vue/LkStackedBarChart.d.ts',
      'vue/LkAvailabilityBars.js',
      'vue/LkAvailabilityBars.d.ts',
      'vue/LkLatencyWaterfall.js',
      'vue/LkLatencyWaterfall.d.ts',
      'vue/LkTimelineStrip.js',
      'vue/LkTimelineStrip.d.ts',
      'vue/LkSparkline.js',
      'vue/LkSparkline.d.ts',
    ]
    for (const rel of chartDistFiles) {
      const content = readFileSync(join(distRoot, rel), 'utf8')
      expect(content).not.toMatch(BRAND_HEX_RE)
      expect(content).not.toMatch(/['"]chart\.js(?:\/[^'"]*)?['"]/i)
    }
  })

  it('enforces notice, version bar, and primitive class redlines', () => {
    const requiredClasses = [
      '.lk-table-wrap',
      '.lk-notice',
      '.lk-notice--ok',
      '.lk-badge--outline',
      '.lk-btn--danger-quiet',
      '.lk-spinner',
      '@keyframes lk-spin',
      '.lk-icon',
      '.lk-icon--spin',
      '.lk-overlay-close',
      '.lk-confirm__message',
      '.lk-drawer-backdrop',
      '.lk-toast__message',
      '.lk-toast__close',
      '.lk-empty',
      '.lk-empty__icon',
      '.lk-empty__title',
      '.lk-empty__desc',
      '.lk-empty__action',
      '.lk-tabs',
      '.lk-tabs__divider',
      '.lk-tabs__after',
      '.lk-tabs__count',
      '.lk-pagination',
      '.lk-pagination__info',
      '.lk-pagination__actions',
      '.lk-pagination__page-size',
      '.lk-pagination__size-select',
      '.lk-pagination__jump',
      '.lk-pagination__jump-input',
      '.lk-sort-btn',
      '.lk-sort-btn--active',
      '.lk-sort-btn--center',
      '.lk-sort-btn--right',
      '.lk-sort-btn--block',
      '.lk-sort-btn--pill',
      '.lk-switch',
      '.lk-refresh-btn',
      '.lk-refresh-btn__label',
      '.lk-copy-btn',
      '.lk-segmented__divider',
      '.lk-segmented--lg',
      '.lk-segmented__item--danger',
      '.lk-segmented--mobile-fill',
      '.lk-time-range',
      '.lk-compare-switch',
      '.lk-date-range-host',
      '.lk-date-range__panel',
      '.lk-range-header',
      '.lk-filter-bar',
      '.lk-filter-bar__chip-code',
      '.lk-stat-card',
      '.lk-stat-card--compact',
      '.lk-stat-card--danger-active',
      '.lk-stat-card__dot',
      '.lk-stat-card__value-extra',
      '.lk-stat-card__value-tip',
      '.lk-stat-card__meta',
      '.lk-stat-card__meta--inline',
      '.lk-stat-card__meta--reserve',
      '.lk-input--full',
      '.lk-notice--soft',
      '.lk-toast--card',
      '.lk-info-tip',
      '.lk-last-updated',
      '.lk-last-updated--block',
      '.lk-version-bar',
      '.lk-backdrop',
      '.lk-dialog',
      '.lk-drawer',
      '.lk-drawer__title',
      '.lk-toast-stack',
      '.lk-select-host',
      '.lk-select-host--block',
      '.lk-select',
      '.lk-select--sm',
      '.lk-select__label',
      '.lk-select__placeholder',
      '.lk-select__caret',
      '.lk-popover',
      '.lk-option',
      '.lk-option--active',
      '.lk-option--selected',
      '.lk-option--disabled',
      '.lk-row-actions-host',
      '.lk-menu',
      '.lk-menu__item',
      '.lk-menu__item--active',
      '.lk-menu__item--danger',
      '.lk-menu__divider',
      '.lk-chart',
      '.lk-chart-tooltip',
      '.lk-chart-legend',
      '.lk-chart-bubble__detail',
      '.lk-chart-bubble__action',
      '.lk-chart-bubble__node--dimmed',
      '.lk-chart-bar__segment--dimmed',
      '.lk-chart-avail__counts',
      '.lk-chart-waterfall__track',
      '.lk-chart-timeline__svg',
      '.lk-chart-sparkline__svg',
    ]
    for (const cls of requiredClasses) {
      expect(primitivesCoreCss).toContain(cls)
      expect(PRIMITIVES_CSS).toContain(cls)
      expect(PRIMITIVES_NEUTRAL_CSS).toContain(cls)
    }

    const baseToastIdx = primitivesCoreCss.search(/\.lk-toast\s*\{/)
    expect(baseToastIdx).toBeGreaterThan(-1)
    for (const mod of ['.lk-toast--info', '.lk-toast--ok', '.lk-toast--warn', '.lk-toast--err']) {
      expect(primitivesCoreCss.indexOf(mod)).toBeGreaterThan(baseToastIdx)
    }

    const noticeBlock = primitivesCoreCss.match(/\.lk-notice\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(noticeBlock).toMatch(/border:\s*1px\s+solid/)
    expect(noticeBlock).not.toMatch(/border-left/)

    const noticeErrIdx = primitivesCoreCss.search(/\.lk-notice--err\s*\{/)
    const noticeSoftIdx = primitivesCoreCss.search(/\.lk-notice--soft\s*\{/)
    expect(noticeSoftIdx).toBeGreaterThan(noticeErrIdx)
    const noticeSoftBlock = primitivesCoreCss.match(/\.lk-notice--soft\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(noticeSoftBlock).toContain('border-color: transparent')
    expect(noticeSoftBlock).toContain('font-size: 12px')
    expect(noticeSoftBlock).toContain('padding: 8px 12px')

    const toastErrIdx = primitivesCoreCss.search(/\.lk-toast--err\s*\{/)
    const toastCardIdx = primitivesCoreCss.search(/\.lk-toast--card\s*\{/)
    expect(toastCardIdx).toBeGreaterThan(toastErrIdx)
    const toastCardBlock = primitivesCoreCss.match(/\.lk-toast--card\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(toastCardBlock).toContain('background: var(--lk-surface)')
    expect(toastCardBlock).toContain('color: var(--lk-ink)')

    const inputFocusIdx = primitivesCoreCss.search(/\.lk-input:focus\s*\{/)
    const inputInvalidFocusIdx = primitivesCoreCss.indexOf('.lk-input--invalid:focus')
    expect(inputInvalidFocusIdx).toBeGreaterThan(inputFocusIdx)
    const inputInvalidBlock = primitivesCoreCss.match(/\.lk-input--invalid,\s*\.lk-input\[aria-invalid='true'\]\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(inputInvalidBlock).toContain('box-shadow: 0 0 0 2px var(--lk-err-soft)')
    const inputInvalidFocusBlock = primitivesCoreCss.match(/\.lk-input--invalid:focus,\s*\.lk-input\[aria-invalid='true'\]:focus\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(inputInvalidFocusBlock).toContain('border-color: var(--lk-err)')

    const segLgBlock = primitivesCoreCss.match(/\.lk-segmented--lg\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(segLgBlock).toContain('height: 38px')
    const segLgItemBlock = primitivesCoreCss.match(/\.lk-segmented--lg\s+\.lk-segmented__item\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(segLgItemBlock).toContain('height: 32px')
    expect(segLgItemBlock).toContain('padding: 0 12px')
    expect(segLgItemBlock).toContain('font-size: 13px')
    expect(primitivesCoreCss).toContain(
      ".lk-segmented__item--danger:hover:where(:not(:disabled):not([aria-disabled='true']):not(.is-active):not([aria-selected='true']):not([aria-pressed='true']):not([data-active='true']))",
    )
    const plainActiveIdx = primitivesCoreCss.indexOf('.lk-segmented--plain .lk-segmented__item.is-active')
    const plainDangerIdx = primitivesCoreCss.indexOf('.lk-segmented--plain .lk-segmented__item--danger.is-active')
    expect(plainDangerIdx).toBeGreaterThan(plainActiveIdx)

    const versionActionBlock = primitivesCoreCss.match(/\.lk-version-bar__action\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(versionActionBlock).toContain('border-radius: var(--lk-radius-control)')
    expect(versionActionBlock).not.toMatch(/9999px|rounded-full/)

    const iconBlock = primitivesCoreCss.match(/\.lk-btn--icon\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(iconBlock).toContain('flex-shrink: 0')
    expect(iconBlock).not.toMatch(/background\s*:/)
    expect(iconBlock).not.toMatch(/border-color\s*:/)

    const smIdx = primitivesCoreCss.search(/\.lk-btn--sm\s*\{/)
    const iconIdx = primitivesCoreCss.search(/\.lk-btn--icon\s*\{/)
    const iconHoverIdx = primitivesCoreCss.indexOf('.lk-btn--icon:hover')
    const iconSmIdx = primitivesCoreCss.indexOf('.lk-btn--icon.lk-btn--sm')
    const primaryIdx = primitivesCoreCss.search(/\.lk-btn--primary\s*\{/)
    expect(smIdx).toBeGreaterThan(-1)
    expect(iconIdx).toBeGreaterThan(smIdx)
    for (const variant of ['.lk-btn--primary', '.lk-btn--secondary', '.lk-btn--ghost', '.lk-btn--danger']) {
      expect(iconIdx).toBeLessThan(primitivesCoreCss.search(new RegExp(`${variant}\\s*\\{`)))
    }
    expect(iconHoverIdx).toBeGreaterThan(-1)
    expect(iconHoverIdx).toBeLessThan(primaryIdx)
    expect(iconSmIdx).toBeGreaterThan(-1)
    expect(iconSmIdx).toBeLessThan(primaryIdx)
    const iconSmBlock = primitivesCoreCss.match(/\.lk-btn--icon\.lk-btn--sm\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(iconSmBlock).toMatch(/padding:\s*0\b/)

    const primaryHoverBlock = primitivesCoreCss.match(/\.lk-btn--primary:hover[^{]*\{([^}]*)\}/)?.[1] ?? ''
    const dangerHoverBlock = primitivesCoreCss.match(/\.lk-btn--danger:hover[^{]*\{([^}]*)\}/)?.[1] ?? ''
    expect(primaryHoverBlock).toContain('color: var(--lk-surface)')
    expect(dangerHoverBlock).toContain('color: var(--lk-surface)')

    for (const css of [primitivesCoreCss, PRIMITIVES_CSS]) {
      const hostIdx = css.search(/\.lk-select-host\s*\{/)
      const hostBlockIdx = css.search(/\.lk-select-host--block\s*\{/)
      expect(hostIdx).toBeGreaterThan(-1)
      expect(hostBlockIdx).toBeGreaterThan(hostIdx)
      const selectHostBlock = css.match(/\.lk-select-host\s*\{([^}]*)\}/)?.[1] ?? ''
      const selectHostFullBlock = css.match(/\.lk-select-host--block\s*\{([^}]*)\}/)?.[1] ?? ''
      const selectHostInner = css.match(/\.lk-select-host\s*>\s*\.lk-select\s*\{([^}]*)\}/)?.[1] ?? ''
      const standaloneSelect = css.match(/(?:^|\n)\.lk-select\s*\{([^}]*)\}/)?.[1] ?? ''
      expect(selectHostBlock).toContain('min-width: min(120px, 100%)')
      expect(selectHostFullBlock).toContain('min-width: 0')
      expect(selectHostInner).toContain('min-width: 0')
      expect(standaloneSelect).toContain('min-width: 120px')
    }
  })

  it('validates src/vue CSS files and dist/vue outputs for redlines and zero global resets', () => {
    for (const file of ['_vue-core.css', 'vue.css', 'vue-neutral.css']) {
      const src = readFileSync(join(process.cwd(), 'src', 'vue', file), 'utf8').replace(/\r\n/g, '\n')
      const dist = readFileSync(join(process.cwd(), 'dist', 'vue', file), 'utf8').replace(/\r\n/g, '\n')
      expect(dist).toBe(src)
    }
    expect(vueCss.trimStart().startsWith("@import '../tokens/primitives.css';")).toBe(true)
    expect(vueNeutralCss.trimStart().startsWith("@import '../tokens/primitives-neutral.css';")).toBe(true)
    for (const promoted of [
      '@keyframes lk-spin',
      '.lk-spinner',
      '.lk-icon',
      '.lk-icon--spin',
      '.lk-overlay-close',
      '.lk-confirm__message',
      '.lk-drawer-backdrop',
      '.lk-toast__message',
      '.lk-toast__close',
    ]) {
      expect(primitivesCoreCss).toContain(promoted)
      expect(vueCoreCss).not.toContain(promoted)
    }

    const resolvedVueCss = resolveCssImports(join(process.cwd(), 'dist', 'vue', 'vue.css')).css
    const resolvedVueNeutralCss = resolveCssImports(join(process.cwd(), 'dist', 'vue', 'vue-neutral.css')).css
    for (const resolved of [resolvedVueCss, resolvedVueNeutralCss]) {
      expect(resolved).toContain('.lk-spinner')
      expect(resolved).toContain('.lk-toast__close')
      expect(resolved).toContain('.lk-overlay-close')
    }
    expect(primitivesCoreCss.match(/\.lk-info-tip__list\s*\{([^}]*)\}/)?.[1] ?? '').toContain('list-style: decimal')
    expect(primitivesCoreCss.match(/\.lk-last-updated\s*\{([^}]*)\}/)?.[1] ?? '').toContain('color: var(--lk-ink-3)')
    expect(primitivesCoreCss.match(/\.lk-stat-card__value\s*\{([^}]*)\}/)?.[1] ?? '').toContain('font-size: var(--lk-stat-value-size, 22px)')
    expect(primitivesCoreCss).toMatch(/\.lk-pagination__jump-input[\s\S]*@media\s*\(max-width:\s*639px\)\s*\{[\s\S]*?\.lk-pagination__jump-input,[\s\S]*?\.lk-pagination__size-select[\s\S]*?font-size:\s*16px/)
    expect(primitivesCoreCss.match(/\.lk-sort-btn--center\s*\{([^}]*)\}/)?.[1] ?? '').not.toContain('width: 100%')
    expect(primitivesCoreCss.match(/\.lk-sort-btn--right\s*\{([^}]*)\}/)?.[1] ?? '').toContain('justify-content: flex-end')
    expect(primitivesCoreCss.match(/\.lk-sort-btn--right\s*\{([^}]*)\}/)?.[1] ?? '').not.toContain('width: 100%')
    expect(primitivesCoreCss.match(/\.lk-sort-btn--block\s*\{([^}]*)\}/)?.[1] ?? '').toContain('width: 100%')
    expect(primitivesCoreCss.match(/\.lk-sort-btn--pill\s*\{([^}]*)\}/)?.[1] ?? '').not.toContain('width: 100%')

    const withoutCommentsAndKeyframes = vueCoreCss
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/@keyframes\s+[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
    for (const match of withoutCommentsAndKeyframes.matchAll(/([^{}]+)\{/g)) {
      const prelude = (match[1] ?? '').trim()
      if (!prelude || prelude.startsWith('@')) continue
      for (const selector of prelude.split(',')) {
        expect(selector.trim().startsWith('.lk-')).toBe(true)
      }
    }
  })

  it('contains zero emoji or dingbat glyphs across src/, test/, contracts/, README.md, and DESIGN.md', () => {
    const root = process.cwd()
    const files: string[] = ['README.md', 'DESIGN.md']
    for (const dir of ['src', 'test', 'contracts']) {
      for (const rel of readdirSync(join(root, dir), { recursive: true }) as string[]) {
        if (/\.(ts|css|md)$/.test(rel)) files.push(join(dir, rel))
      }
    }
    const offenders: string[] = []
    for (const rel of files) {
      const content = readFileSync(join(root, rel), 'utf8')
      for (const hit of findDisallowedEmoji(content)) {
        offenders.push(`${rel}:${hit.line}:${hit.column} ${hit.codePoint}`)
      }
    }
    expect(offenders).toEqual([])
  })
})
