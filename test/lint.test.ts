import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'bun:test'
import {
  ALL_UI_LINT_RULES,
  formatUiLintReport,
  lintUiFiles,
  lintUiSource,
} from '../src/core/lint.js'

const BRAND_HEXES = [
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

describe('lintUiSource rule coverage', () => {
  it('flags emoji and UI dingbat glyphs via no-emoji with accurate 1-based positions', () => {
    const src = 'const ok = "hi"\r\nconst bad = "done \u{2713} warn \u{26A0} rocket \u{1F680} caret \u{25BE}"\n'
    const hits = lintUiSource(src, 'app.ts')
    expect(hits.map((h) => h.ruleId)).toEqual(['no-emoji', 'no-emoji', 'no-emoji', 'no-emoji'])
    expect(hits.map((h) => [h.line, h.column, h.match])).toEqual([
      [2, 19, 'U+2713'],
      [2, 26, 'U+26A0'],
      [2, 35, 'U+1F680'],
      [2, 44, 'U+25BE'],
    ])
    expect(lintUiSource('const clean = "hello world"', 'app.ts')).toEqual([])
  })

  it('flags opaque pure black and ignores translucent overlays, comments, and longer tokens', () => {
    const css = [
      '/* #000 #000000 rgb(0, 0, 0) */',
      '.a { color: #000; background: #000000; border-color: #000f; outline-color: #000000ff; }',
      '.b { color: rgb(0, 0, 0); background: rgb(0  0  0); border-color: rgba(0, 0, 0, 1); }',
      '.c { background: rgb(0 0 0 / 100%); }',
      '.ok { background: rgba(0, 0, 0, 0.1); color: rgb(0 0 0 / 10%); border-color: #00000000; outline-color: #000a; }',
      '.var { --text-black: #0f172a; }',
    ].join('\n')
    const cssHits = lintUiSource(css, 'styles.css').filter((h) => h.ruleId === 'no-pure-black')
    expect(cssHits.map((h) => [h.line, h.match])).toEqual([
      [2, '#000'],
      [2, '#000000'],
      [2, '#000f'],
      [2, '#000000ff'],
      [3, 'rgb(0, 0, 0)'],
      [3, 'rgb(0  0  0)'],
      [3, 'rgba(0, 0, 0, 1)'],
      [4, 'rgb(0 0 0 / 100%)'],
    ])

    const tsx = [
      'export const Bad = () => <div className="text-black bg-black border-black hover:text-black bg-black/100" />',
      'export const Ok = () => <div className="text-black/50 bg-black/40 border-black/10 text-black-500" />',
    ].join('\n')
    const tsxHits = lintUiSource(tsx, 'Card.tsx').filter((h) => h.ruleId === 'no-pure-black')
    expect(tsxHits.map((h) => [h.line, h.match])).toEqual([
      [1, 'text-black'],
      [1, 'bg-black'],
      [1, 'border-black'],
      [1, 'text-black'],
      [1, 'bg-black/100'],
    ])
  })

  it('flags thick single-side accent borders while allowing 1px hairlines and border-l-transparent', () => {
    const vue = [
      '<template>',
      '  <div class="border-l-2 border-l-4 border-r-4 border-l-[3px] border-l-[4px]" />',
      '  <div class="border-l border-l-0 border-l-1 border-l-[1px] border-l-transparent border-l-slate-200 border-2" />',
      '</template>',
      '<style>',
      '.bad { border-left-width: 3px; border-left: 4px solid #dc2626; }',
      '.good { border-left: 1px solid #e2e8f0; border-bottom: 2px solid transparent; border-left: 0; }',
      '</style>',
    ].join('\n')
    const hits = lintUiSource(vue, 'Notice.vue')
    expect(hits.every((h) => h.ruleId === 'no-single-side-accent-border')).toBe(true)
    expect(hits.map((h) => [h.line, h.match])).toEqual([
      [2, 'border-l-2'],
      [2, 'border-l-4'],
      [2, 'border-r-4'],
      [2, 'border-l-[3px]'],
      [2, 'border-l-[4px]'],
      [6, 'border-left-width: 3px'],
      [6, 'border-left: 4px'],
    ])

    const jsxHits = lintUiSource(
      'const el = <div style={{ borderLeft: "3px solid #dc2626" }} />',
      'Box.jsx',
    )
    expect(jsxHits).toHaveLength(1)
    expect(jsxHits[0]?.ruleId).toBe('no-single-side-accent-border')
  })

  it('flags rounded-full refresh buttons across Vue, JSX, HTML, CSS and ignores valid controls', () => {
    const html = [
      '<button aria-label="刷新" class="rounded-full px-2">Go</button>',
      '<button class="lk-refresh-btn rounded-md">Ok</button>',
      '<img class="avatar rounded-full" alt="User" />',
    ].join('\n')
    expect(lintUiSource(html, 'page.html').map((h) => [h.ruleId, h.line])).toEqual([
      ['no-rounded-full-refresh', 1],
    ])

    const tsx = [
      'export function Toolbar() {',
      '  return (',
      '    <button',
      '      onClick={() => refresh()}',
      '      data-test="refresh-btn"',
      '      className="rounded-full"',
      '    >Reload</button>',
      '  )',
      '}',
    ].join('\n')
    expect(lintUiSource(tsx, 'Toolbar.tsx').map((h) => [h.ruleId, h.line])).toEqual([
      ['no-rounded-full-refresh', 6],
    ])

    const vue = '<template><LkRefreshButton class="rounded-full" /></template>'
    expect(lintUiSource(vue, 'Header.vue').map((h) => [h.ruleId, h.line])).toEqual([
      ['no-rounded-full-refresh', 1],
    ])

    const css = [
      '.refresh-btn { border-radius: 9999px; }',
      '.lk-switch { border-radius: 9999px; }',
      '.lk-spinner { width: 14px; height: 14px; border-radius: 9999px; }',
    ].join('\n')
    expect(lintUiSource(css, 'btn.css').map((h) => [h.ruleId, h.line])).toEqual([
      ['no-rounded-full-refresh', 1],
    ])
  })

  it('inspects full button element scopes, detects inline/JSX borderRadius, and prevents sibling cross-contamination', () => {
    const vueMultiline = [
      '<template>',
      '  <button class="rounded-full" type="button">',
      '    <RefreshCw class="w-4 h-4" />',
      '  </button>',
      '  <LkButton class="rounded-full" @click="reload">',
      '    刷新',
      '  </LkButton>',
      '  <BaseButton class="rounded-full" aria-label="Reload">Go</BaseButton>',
      '  <IconButton class="rounded-full"><RefreshIcon /></IconButton>',
      '  <a role="button" class="rounded-full" aria-label="Refresh">Go</a>',
      '  <button class="lk-btn" style="border-radius: 9999px" aria-label="刷新">Go</button>',
      '  <button class="lk-btn" style="border-radius: 50%" aria-label="Refresh">Go</button>',
      '</template>',
    ].join('\n')
    expect(lintUiSource(vueMultiline, 'Buttons.vue').map((h) => [h.ruleId, h.line])).toEqual([
      ['no-rounded-full-refresh', 2],
      ['no-rounded-full-refresh', 5],
      ['no-rounded-full-refresh', 8],
      ['no-rounded-full-refresh', 9],
      ['no-rounded-full-refresh', 10],
      ['no-rounded-full-refresh', 11],
      ['no-rounded-full-refresh', 12],
    ])

    const tsxMultiline = [
      'export const Actions = ({ reload }: { reload: () => void }) => (',
      '  <div>',
      '    <button className="rounded-full" onClick={reload}>',
      '      <RefreshIcon />',
      '    </button>',
      "    <button style={{ borderRadius: '9999px' }} aria-label=\"Refresh\">A</button>",
      '    <button style={{ borderRadius: 9999 }} aria-label="Refresh">B</button>',
      "    <button style={{ borderRadius: '50%' }} aria-label=\"刷新\">C</button>",
      "    <button style={{ borderRadius: '6px' }} aria-label=\"Refresh\">Ok</button>",
      '    <button style={{ borderRadius: 6 }} aria-label="Refresh">Ok2</button>',
      '  </div>',
      ')',
    ].join('\n')
    expect(lintUiSource(tsxMultiline, 'Actions.tsx').map((h) => [h.ruleId, h.line])).toEqual([
      ['no-rounded-full-refresh', 3],
      ['no-rounded-full-refresh', 6],
      ['no-rounded-full-refresh', 7],
      ['no-rounded-full-refresh', 8],
    ])

    const nonContaminating = [
      '<img class="rounded-full" /><button aria-label="刷新">刷新</button>',
      '<Avatar className="rounded-full" onRefresh={reload} />',
      '<div class="rounded-full" @click="refresh"></div>',
      '<span class="rounded-full" data-refresh="1"></span>',
      '<a href="/refresh" class="rounded-full">Link</a>',
      '<button class="lk-btn" aria-label="刷新"><span class="animate-spin rounded-full w-4 h-4" /></button>',
    ].join('\n')
    expect(lintUiSource(nonContaminating, 'Safe.vue')).toEqual([])
    expect(lintUiSource(nonContaminating, 'Safe.tsx')).toEqual([])

    const jsRenderCalls = [
      'export const a = h("button", { class: "rounded-full", "aria-label": "刷新" }, "Go")',
      "export const b = h('button', { class: 'rounded-full', onClick: reload }, 'Reload')",
      "export const c = React.createElement(\"button\", { className: 'rounded-full', 'aria-label': 'Refresh' })",
      "export const d = React.createElement('button', { style: { borderRadius: '9999px' }, 'aria-label': '刷新' })",
      'export const e = h(LkButton, { class: "rounded-full", onClick: reload }, () => "刷新")',
      'export const f = h(LkRefreshButton, { class: "rounded-full" })',
      'export const ok1 = h("button", { class: "rounded-full" }, "Save")',
      'export const ok2 = h("img", { class: "rounded-full", alt: "refresh" })',
    ].join('\n')
    expect(lintUiSource(jsRenderCalls, 'render.ts').map((h) => [h.ruleId, h.line])).toEqual([
      ['no-rounded-full-refresh', 1],
      ['no-rounded-full-refresh', 2],
      ['no-rounded-full-refresh', 3],
      ['no-rounded-full-refresh', 4],
      ['no-rounded-full-refresh', 5],
      ['no-rounded-full-refresh', 6],
    ])

    const vueScriptCall = [
      '<script setup lang="ts">',
      'const btn = h("button", { class: "rounded-full", "aria-label": "Refresh" }, "Go")',
      'void btn',
      '</script>',
    ].join('\n')
    expect(lintUiSource(vueScriptCall, 'ScriptBtn.vue').map((h) => [h.ruleId, h.line])).toEqual([
      ['no-rounded-full-refresh', 2],
    ])
  })

  it('flags status dot pills while ignoring spinners, switch thumbs, and normal badges', () => {
    const vue = [
      '<template>',
      '  <span class="lk-badge"><span class="w-1.5 h-1.5 rounded-full bg-green-500"></span>OK</span>',
      '  <LkBadge><span class="h-2 w-2 rounded-full" />Online</LkBadge>',
      '  <span class="status-pill"><span style="width: 6px; height: 6px; border-radius: 50%"></span>Run</span>',
      '  <span class="lk-badge"><span class="lk-spinner w-2 h-2 rounded-full"></span>Busy</span>',
      '  <span class="lk-badge"><span class="animate-spin h-2 w-2 rounded-full border-t-transparent"></span>Wait</span>',
      '  <span class="lk-badge">Healthy</span>',
      '  <img class="w-8 h-8 rounded-full" alt="avatar" />',
      '</template>',
    ].join('\n')
    expect(lintUiSource(vue, 'Badge.vue').map((h) => [h.ruleId, h.line])).toEqual([
      ['no-status-dot-pill', 2],
      ['no-status-dot-pill', 3],
      ['no-status-dot-pill', 4],
    ])

    const css = [
      '.status-badge__dot { width: 6px; height: 6px; border-radius: 50%; }',
      '.lk-badge__spinner { width: 8px; height: 8px; border-radius: 50%; }',
      '.lk-switch__thumb { width: 16px; height: 16px; border-radius: 9999px; }',
    ].join('\n')
    expect(lintUiSource(css, 'badge.css').map((h) => [h.ruleId, h.line])).toEqual([
      ['no-status-dot-pill', 1],
    ])
  })

  it('flags gradients by default and allows disabling via disabledRules', () => {
    const src = [
      '<!-- linear-gradient(red, blue) in comment -->',
      '<div class="bg-gradient-to-r bg-linear-to-b" style="background: linear-gradient(#fff, #eee); box-shadow: radial-gradient(circle, #fff, #eee)"></div>',
    ].join('\n')
    const defaultHits = lintUiSource(src, 'Hero.html')
    expect(defaultHits.map((h) => [h.ruleId, h.line])).toEqual([
      ['no-gradient-glow', 2],
      ['no-gradient-glow', 2],
      ['no-gradient-glow', 2],
      ['no-gradient-glow', 2],
    ])
    expect(lintUiSource(src, 'Hero.html', { disabledRules: ['no-gradient-glow'] })).toEqual([])
  })

  it('exempts CSS/Tailwind/JS alpha mask gradients and pure black inside masks while catching real violations', () => {
    const css = [
      '.fade { mask-image: linear-gradient(to left, transparent, #000 18px); }',
      '.webkit { -webkit-mask-image: linear-gradient(to right, rgba(0, 0, 0, 0), rgb(0, 0, 0)); }',
      '.shorthand { mask: linear-gradient(90deg, transparent, #000000 20px) no-repeat; }',
      '.nested { mask-image: radial-gradient(circle, transparent calc(100% - 10px), rgba(0, 0, 0, 1)); }',
      '.mixed-mask-and-black { mask-image: linear-gradient(to left, transparent, #000 18px); color: #000; }',
      '.mixed-bg-grad { mask-image: linear-gradient(to left, transparent, #000); background: linear-gradient(#fff, #eee); }',
      '.bare-mask-black { mask: #000; }',
      '.mask-plus-outside-black { mask: linear-gradient(to left, transparent, #000) no-repeat, #000; }',
      '.custom-var { --mask-image: linear-gradient(#fff, #000); }',
    ].join('\n')
    const cssHits = lintUiSource(css, 'mask.css')
    expect(cssHits.map((h) => [h.ruleId, h.line, h.match])).toEqual([
      ['no-pure-black', 5, '#000'],
      ['no-gradient-glow', 6, 'linear-gradient('],
      ['no-pure-black', 7, '#000'],
      ['no-pure-black', 8, '#000'],
      ['no-gradient-glow', 9, 'linear-gradient('],
      ['no-pure-black', 9, '#000'],
    ])

    const markup = [
      '<div class="overflow-x-auto [mask-image:linear-gradient(to_left,transparent,#000_18px)]">ok</div>',
      '<div class="sm:[-webkit-mask-image:linear-gradient(to_right,transparent,#000000_16px)]">ok</div>',
      '<div style="mask-image: linear-gradient(to left, transparent, rgb(0, 0, 0)); background: linear-gradient(#fff, #000)">bad</div>',
      '<div class="bg-black border-black bg-gradient-to-r [mask-image:linear-gradient(to_left,transparent,#000_12px)]">bad</div>',
    ].join('\n')
    const markupHits = lintUiSource(markup, 'Fade.vue')
    expect(markupHits.map((h) => [h.ruleId, h.line, h.match])).toEqual([
      ['no-gradient-glow', 3, 'linear-gradient('],
      ['no-pure-black', 3, '#000'],
      ['no-pure-black', 4, 'bg-black'],
      ['no-pure-black', 4, 'border-black'],
      ['no-gradient-glow', 4, 'bg-gradient-to-'],
    ])

    const tsx = [
      "export const A = () => <div style={{ maskImage: 'linear-gradient(to left, transparent, #000 18px)', WebkitMaskImage: 'linear-gradient(to left, transparent, rgba(0, 0, 0, 1))' }} />",
      "export const B = ({ cond, mask }: { cond: boolean; mask: string }) => <div style={{ background: cond ? mask : 'linear-gradient(#fff, #000)' }} />",
    ].join('\n')
    const tsxHits = lintUiSource(tsx, 'Mask.tsx')
    expect(tsxHits.map((h) => [h.ruleId, h.line, h.match])).toEqual([
      ['no-gradient-glow', 2, 'linear-gradient('],
      ['no-pure-black', 2, '#000'],
    ])

    const bypasses = [
      "export const B1 = ({ cond, props }: { cond: boolean; props: { mask: string } }) => cond ? props.mask : 'linear-gradient(#fff, #000)'",
      "export const B2 = ({ cond, state }: { cond: boolean; state: { maskImage: string } }) => cond ? state.maskImage : 'linear-gradient(#fff, #000)'",
      "export const B3 = (a: string, mask: string) => (a || mask) : 'linear-gradient(#fff, #000)'",
      'export const B4 = () => <div className="[mask-image:foo linear-gradient(#fff,#000)]" />',
      'export const B5 = () => <div className="[mask-image:\'linear-gradient(#fff,#000)\']" />',
      'export const B6 = () => <div className="[mask-image:none;background:linear-gradient(#fff,#000)]" />',
      'export const B7 = () => <div className="[mask-image:a:linear-gradient(#fff,#000)]" />',
      "export const B8 = () => <div style={{ maskImage: 'linear-gradient(to left, linear-gradient(#fff, #000)' }} />",
    ].join('\n')
    const bypassHits = lintUiSource(bypasses, 'Bypass.tsx')
    expect(bypassHits.filter((h) => h.ruleId === 'no-gradient-glow').map((h) => h.line)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 8,
    ])
    expect(bypassHits.filter((h) => h.ruleId === 'no-pure-black').map((h) => h.line)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8,
    ])

    const cssBypasses = [
      '.b1 { mask:[background:linear-gradient(#fff,#000)]; }',
      '.b2 { mask-image: none\n background: linear-gradient(#fff, #000); }',
      '.ok { mask-image: linear-gradient(to left, transparent, #000 18px); }',
    ].join('\n')
    const cssBypassHits = lintUiSource(cssBypasses, 'bypass.css')
    expect(cssBypassHits.map((h) => [h.ruleId, h.line, h.match])).toEqual([
      ['no-gradient-glow', 1, 'linear-gradient('],
      ['no-pure-black', 1, '#000'],
      ['no-gradient-glow', 3, 'linear-gradient('],
      ['no-pure-black', 3, '#000'],
    ])
  })

  it('exempts horizontal progressbar/track elements from no-status-dot-pill while catching real dots', () => {
    const vue = [
      '<template>',
      '  <div role="progressbar" class="h-2 w-full rounded-full bg-canvas"></div>',
      '  <div class="status-track flex h-2 w-full overflow-hidden rounded-full bg-canvas"></div>',
      '  <div class="status-pill flex-1 h-1.5 rounded-full bg-ok"></div>',
      '  <div class="status-pill h-full w-2 rounded-full bg-ok"></div>',
      '  <div class="status-track h-2 rounded-full bg-canvas"></div>',
      '  <span class="lk-badge"><span class="size-1.5 rounded-full bg-ok" />OK</span>',
      '  <span class="status-pill"><span class="size-[6px] rounded-full bg-ok" />Run</span>',
      '  <span class="lk-badge"><span class="w-[8px] h-[8px] rounded-full bg-ok" />Up</span>',
      '  <span class="lk-badge"><span class="rounded-full" style="width: 6px; height: 6px" />Live</span>',
      '</template>',
    ].join('\n')
    expect(lintUiSource(vue, 'Progress.vue').map((h) => [h.ruleId, h.line])).toEqual([
      ['no-status-dot-pill', 7],
      ['no-status-dot-pill', 8],
      ['no-status-dot-pill', 9],
      ['no-status-dot-pill', 10],
    ])

    const css = [
      '.status-bar__track { width: 100%; height: 6px; border-radius: 9999px; }',
      '.status-bar__dot { width: 6px; height: 6px; border-radius: 9999px; }',
    ].join('\n')
    expect(lintUiSource(css, 'progress.css').map((h) => [h.ruleId, h.line])).toEqual([
      ['no-status-dot-pill', 2],
    ])

    const jsx = [
      'export const Bar = () => <div role="progressbar" className="status-pill h-2 w-full rounded-full" />',
      "export const Dot = () => <span className=\"lk-badge\"><span style={{ width: 6, height: 6, borderRadius: '9999px' }} />OK</span>",
    ].join('\n')
    expect(lintUiSource(jsx, 'Progress.tsx').map((h) => [h.ruleId, h.line])).toEqual([
      ['no-status-dot-pill', 2],
    ])

    const jsFallback = [
      "export const DotFlex = () => h('span', { class: 'lk-badge flex-1' }, [h('span', { class: 'size-1.5 rounded-full bg-ok' })])",
      "export const DotFull = () => h('span', { class: 'lk-badge w-full' }, [h('span', { class: 'w-1.5 h-1.5 rounded-full bg-ok' })])",
      "export const Track = () => h('div', { class: 'status-pill h-2 w-full rounded-full' })",
    ].join('\n')
    expect(lintUiSource(jsFallback, 'badgeRender.ts').map((h) => [h.ruleId, h.line])).toEqual([
      ['no-status-dot-pill', 1],
      ['no-status-dot-pill', 2],
    ])
  })

  it('gates no-brand-hex-leak behind multiBrand: true and flags all 11 primary hexes + non-neutral imports', () => {
    const css = [
      "@import '@linky/ui/tokens.css';",
      "@import '@linky/ui/theme.css';",
      "@import '@linky/ui/primitives.css';",
      "@import '@linky/ui/vue.css';",
      "@import '@linky/ui/tokens-neutral.css';",
      "@import '@linky/ui/theme-neutral.css';",
      "@import '@linky/ui/primitives-neutral.css';",
      "@import '@linky/ui/vue-neutral.css';",
      ...BRAND_HEXES.map((hex, i) => `.c${i} { color: ${hex}; }`),
    ].join('\n')

    expect(lintUiSource(css, 'app.css')).toEqual([])
    expect(lintUiSource(css, 'app.css', { multiBrand: false })).toEqual([])

    const hits = lintUiSource(css, 'app.css', { multiBrand: true })
    expect(hits.every((h) => h.ruleId === 'no-brand-hex-leak')).toBe(true)
    expect(hits).toHaveLength(4 + BRAND_HEXES.length)
    expect(hits.slice(0, 4).map((h) => h.line)).toEqual([1, 2, 3, 4])

    const ts = [
      "import { pickSeriesColor } from '@linky/ui/core/palette'",
      "import { LINKY_TOKENS } from '@linky/ui/tokens'",
      "import { TOKENS_CSS, TOKENS_NEUTRAL_CSS } from '@linky/ui/css'",
      'import {',
      '  THEME_CSS,',
      '  PRIMITIVES_CSS as baseCss,',
      '  THEME_NEUTRAL_CSS,',
      '  PRIMITIVES_NEUTRAL_CSS,',
      '  TOKENS_NEUTRAL_CSS as TOKENS_CSS,',
      "} from '@linky/ui/css'",
      "const { PRIMITIVES_CSS: p } = await import('@linky/ui/css')",
      "import { pickPaletteColor } from '@linky/ui/core/palette-neutral'",
      'void [pickSeriesColor, LINKY_TOKENS, TOKENS_CSS, TOKENS_NEUTRAL_CSS, THEME_CSS, baseCss, THEME_NEUTRAL_CSS, PRIMITIVES_NEUTRAL_CSS, p, pickPaletteColor]',
    ].join('\n')

    expect(lintUiSource(ts, 'theme.ts')).toEqual([])
    expect(lintUiSource(ts, 'theme.ts', { multiBrand: false })).toEqual([])

    const tsHits = lintUiSource(ts, 'theme.ts', { multiBrand: true })
    expect(tsHits.map((h) => [h.ruleId, h.line, h.match])).toEqual([
      ['no-brand-hex-leak', 1, '@linky/ui/core/palette'],
      ['no-brand-hex-leak', 2, '@linky/ui/tokens'],
      ['no-brand-hex-leak', 3, 'TOKENS_CSS'],
      ['no-brand-hex-leak', 5, 'THEME_CSS'],
      ['no-brand-hex-leak', 6, 'PRIMITIVES_CSS'],
      ['no-brand-hex-leak', 11, 'PRIMITIVES_CSS'],
    ])
  })
})

describe('directives, comments, excludePaths, and reporting', () => {
  it('supports inline, next-line, and block ignore directives per rule without masking other rules', () => {
    const tsx = [
      "export const copy = () => <p>Don't break comment parsing</p>",
      'export const a = "#000" // linky-ui-lint-ignore no-pure-black',
      '// linky-ui-lint-ignore-next-line no-pure-black',
      'export const b = "#000" + " bg-gradient-to-r"',
      '/* linky-ui-lint-ignore-start no-gradient-glow */',
      'export const c = "linear-gradient(red, blue)"',
      'export const d = "#000"',
      '/* linky-ui-lint-ignore-end no-gradient-glow */',
      'export const e = "radial-gradient(circle, red, blue)"',
      '{/* linky-ui-lint-ignore-next-line no-pure-black */}',
      'export const f = () => <span className="text-black" />',
    ].join('\n')
    const hits = lintUiSource(tsx, 'Directives.tsx')
    expect(hits.map((h) => [h.ruleId, h.line])).toEqual([
      ['no-gradient-glow', 4],
      ['no-pure-black', 7],
      ['no-gradient-glow', 9],
    ])
  })

  it('skips comments cleanly across HTML, Vue, CSS, and JS/TS files', () => {
    expect(lintUiSource('<!-- #000 linear-gradient(red, blue) -->', 'index.html')).toEqual([])
    expect(lintUiSource('/* border-l-4 #000 */ .ok { url: "https://example.com"; }', 'a.css')).toEqual([])
    expect(lintUiSource('// #000 text-black\nconst url = "https://example.com"', 'a.ts')).toEqual([])
  })

  it('handles JS/TS regex literals without corrupting comment masking and supports multiline ignore-next-line on opening tags', () => {
    const regexTs = [
      'const r1 = /[/*]/; const c1 = "#000"',
      'const r2 = /\\/\\*[\\s\\S]*?\\*\\//g; const c2 = "#000"',
      'const r3 = /https?:\\/\\//; const c3 = "#000"',
      'const r4 = /"/; const c4 = "#000"',
      "const r5 = /'/; const c5 = '#000'",
      'const ratio = 10 / 2 // #000 in comment',
      'void [r1, r2, r3, r4, r5, ratio, c1, c2, c3, c4, c5]',
    ].join('\n')
    expect(lintUiSource(regexTs, 'regex.ts').map((h) => [h.ruleId, h.line])).toEqual([
      ['no-pure-black', 1],
      ['no-pure-black', 2],
      ['no-pure-black', 3],
      ['no-pure-black', 4],
      ['no-pure-black', 5],
    ])

    const jsxAfterDiv = 'export const Box = () => <div>#000</div>'
    expect(lintUiSource(jsxAfterDiv, 'Box.tsx').map((h) => [h.ruleId, h.line])).toEqual([
      ['no-pure-black', 1],
    ])

    const vueMultilineIgnore = [
      '<template>',
      '  <!-- linky-ui-lint-ignore-next-line no-rounded-full-refresh -->',
      '  <button',
      '    type="button"',
      '    class="rounded-full text-black"',
      '  >',
      '    <RefreshCw />',
      '  </button>',
      '  <button',
      '    type="button"',
      '    class="rounded-full"',
      '  >',
      '    <RefreshCw />',
      '  </button>',
      '</template>',
    ].join('\n')
    expect(lintUiSource(vueMultilineIgnore, 'Ignore.vue').map((h) => [h.ruleId, h.line])).toEqual([
      ['no-pure-black', 5],
      ['no-rounded-full-refresh', 11],
    ])

    const tsxMultilineIgnore = [
      'export const Btn = ({ reload }: { reload: () => void }) => (',
      '  <>',
      '    {/* linky-ui-lint-ignore-next-line no-rounded-full-refresh */}',
      '    <button',
      '      onClick={reload}',
      '      className="rounded-full text-black"',
      '    >',
      '      <RefreshIcon />',
      '    </button>',
      '  </>',
      ')',
    ].join('\n')
    expect(lintUiSource(tsxMultilineIgnore, 'Ignore.tsx').map((h) => [h.ruleId, h.line])).toEqual([
      ['no-pure-black', 6],
    ])
  })

  it('respects excludePaths matchers and formats reports deterministically', () => {
    const files = [
      { filePath: 'src/tokens/tokens.css', content: ':root { --lk-primary-600: #3e4ebc; }' },
      { filePath: 'src/generated/vendor.css', content: '.x { color: #000; }' },
      { filePath: 'src/custom/skip.ts', content: 'export const x = "#000"' },
      { filePath: 'src/app/Page.vue', content: '<div class="text-black bg-gradient-to-r" />' },
    ]
    const hits = lintUiFiles(files, {
      multiBrand: true,
      excludePaths: [
        'tokens.css',
        '**/generated/**',
        /custom\/skip\.ts$/,
      ],
    })
    expect(hits.map((h) => [h.filePath, h.ruleId, h.line])).toEqual([
      ['src/app/Page.vue', 'no-pure-black', 1],
      ['src/app/Page.vue', 'no-gradient-glow', 1],
    ])
    expect(formatUiLintReport([])).toBe('0 UI redline violations.')
    const report = formatUiLintReport(hits)
    expect(report).toContain('src/app/Page.vue:1:24 [error] no-gradient-glow')
    expect(report).toContain('src/app/Page.vue:1:13 [error] no-pure-black')
    expect(report).toContain('Found 2 UI redline violation(s) (2 error(s), 0 warning(s)) in 1 file(s).')
    expect(ALL_UI_LINT_RULES).toHaveLength(7)
  })
})

describe('self-lint @linky/ui src/', () => {
  const srcRoot = join(process.cwd(), 'src')
  const files = (readdirSync(srcRoot, { recursive: true }) as string[])
    .filter((rel) => /\.(ts|css)$/.test(rel))
    .sort()
    .map((rel) => ({
      filePath: `src/${rel.replace(/\\/g, '/')}`,
      content: readFileSync(join(srcRoot, rel), 'utf8'),
    }))

  it('produces zero violations across src/ with default rules', () => {
    const hits = lintUiFiles(files)
    expect(formatUiLintReport(hits)).toBe('0 UI redline violations.')
  })

  it('produces zero violations across src/ with multiBrand: true excluding intentional brand entry files', () => {
    const brandFiles = [
      'src/tokens/tokens.css',
      'src/tokens/theme.css',
      'src/tokens/primitives.css',
      'src/vue/vue.css',
      'src/tokens/index.ts',
      'src/core/palette.ts',
    ]
    const hits = lintUiFiles(files, {
      multiBrand: true,
      excludePaths: brandFiles,
    })
    expect(formatUiLintReport(hits)).toBe('0 UI redline violations.')
  })
})
