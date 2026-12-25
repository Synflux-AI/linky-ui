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
