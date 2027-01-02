import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, expect, it } from 'bun:test'
import { LINKY_UI_CONTRACTS, getUiContract, type UiContractId } from '../src/contracts/index.js'
import { ALL_UI_LINT_RULES } from '../src/core/lint.js'
import { findDisallowedEmoji } from '../src/core/noEmoji.js'

const ROOT = process.cwd()

const EXPECTED_CONTROLS: UiContractId[] = [
  'tabs',
  'segmented',
  'time-range-segmented',
  'comparison-switch',
  'date-range-popover',
  'range-page-header',
  'active-filter-bar',
  'stat-card',
  'info-tip',
  'refresh-button',
  'last-updated',
  'async-overlay-dialog-drawer',
  'select',
  'filter-select',
  'row-actions-menu',
  'hover-tip',
  'anchored-confirm',
  'drawer-content',
  'button',
  'input',
  'badge',
  'switch',
  'notice',
  'empty-state',
  'pagination',
  'copy-button',
  'table-sort-button',
  'toast',
  'version-banner',
  'table',
  'choice-group',
  'file-upload',
  'code-block',
  'entity-card',
  'app-switcher',
]

const EXPECTED_CHARTS: UiContractId[] = [
  'bubble-quadrant',
  'stacked-bar',
  'availability-bars',
  'latency-waterfall',
  'timeline-strip',
  'sparkline',
]

const VALID_RULE_SET = new Set<string>(ALL_UI_LINT_RULES)

function resolveCssImports(filePath: string, seen = new Set<string>()): string {
  const abs = resolve(filePath)
  if (seen.has(abs)) throw new Error(`Circular CSS import: ${abs}`)
  seen.add(abs)
  const content = readFileSync(abs, 'utf8').replace(/\r\n/g, '\n')
  return content.replace(/^\s*@import\s+['"]([^'"]+)['"];\s*\n*/gm, (_m, target: string) =>
    `${resolveCssImports(join(dirname(abs), target), new Set(seen))}\n`,
  )
}

function extractCssClassSelectors(css: string): Set<string> {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const classes = new Set<string>()
  const re = /\.(lk-[a-zA-Z0-9_-]+)/g
  let match: RegExpExecArray | null
  while ((match = re.exec(withoutComments)) !== null) {
    classes.add(`.${match[1]}`)
  }
  return classes
}

describe('LINKY_UI_CONTRACTS registry integrity (zero drift)', () => {
  it('covers all control and chart patterns with unique IDs and getUiContract lookup', () => {
    const ids = LINKY_UI_CONTRACTS.map((c) => c.id)
    expect(new Set(ids).size).toBe(LINKY_UI_CONTRACTS.length)
    expect(LINKY_UI_CONTRACTS.filter((c) => c.category === 'control').map((c) => c.id)).toEqual(EXPECTED_CONTROLS)
    expect(LINKY_UI_CONTRACTS.filter((c) => c.category === 'chart').map((c) => c.id)).toEqual(EXPECTED_CHARTS)

    for (const id of [...EXPECTED_CONTROLS, ...EXPECTED_CHARTS]) {
      const found = getUiContract(id)
      expect(found).toBeDefined()
      expect(found?.id).toBe(id)
      expect(found?.invariants.length).toBeGreaterThan(0)
    }
    expect(getUiContract('non-existent-pattern')).toBeUndefined()
  })

  it('matches every cssPrimitives selector against built dist/ neutral CSS outputs', () => {
    const neutralPrimitives = resolveCssImports(join(ROOT, 'dist', 'tokens', 'primitives-neutral.css'))
    const neutralVue = resolveCssImports(join(ROOT, 'dist', 'vue', 'vue-neutral.css'))
    const availableClasses = extractCssClassSelectors(`${neutralPrimitives}\n${neutralVue}`)

    const missing: string[] = []
    for (const contract of LINKY_UI_CONTRACTS) {
      for (const selector of contract.cssPrimitives) {
        if (!availableClasses.has(selector)) {
          missing.push(`${contract.id}: ${selector}`)
        }
      }
    }
    expect(missing).toEqual([])
    expect(getUiContract('bubble-quadrant').cssPrimitives).toContain('.lk-chart__scroll')
    expect(getUiContract('stacked-bar').cssPrimitives).not.toContain('.lk-chart__scroll')
  })

  it('matches core and DOM specifiers against package.json exports and real dist/ files', async () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
      exports: Record<string, string | Record<string, string>>
    }
    const missing: string[] = []
    const checked = new Set<string>()

    for (const contract of LINKY_UI_CONTRACTS) {
      const modules = [...contract.coreModules]
      if (contract.dom) modules.push(contract.dom.module)
      for (const spec of modules) {
        if (!spec.startsWith('@linky/ui/')) {
          missing.push(`${contract.id}: invalid prefix ${spec}`)
          continue
        }
        const subpath = `./${spec.slice('@linky/ui/'.length)}`
        const target = pkg.exports[subpath]
        if (!target || typeof target === 'string') {
          missing.push(`${contract.id}: missing export ${subpath}`)
          continue
        }
        if (!target.default || !existsSync(join(ROOT, target.default))) {
          missing.push(`${contract.id}: missing dist default ${target.default}`)
          continue
        }
        if (!target.types || !existsSync(join(ROOT, target.types))) {
          missing.push(`${contract.id}: missing dist types ${target.types}`)
          continue
        }
        if (contract.dom?.module === spec) {
          const mod = await import(join(ROOT, target.default))
          expect(typeof mod[contract.dom.mount]).toBe('function')
        } else if (!checked.has(target.default)) {
          checked.add(target.default)
          const mod = await import(join(ROOT, target.default))
          expect(Object.keys(mod).length).toBeGreaterThan(0)
        }
      }
    }
    expect(missing).toEqual([])
  })

  it('matches every vueComponent against dist/vue/index.js and dist/vue/charts.js', async () => {
    const vueMod = await import(join(ROOT, 'dist', 'vue', 'index.js'))
    const chartsMod = await import(join(ROOT, 'dist', 'vue', 'charts.js'))
    const missing: string[] = []

    for (const contract of LINKY_UI_CONTRACTS) {
      const names = Array.isArray(contract.vueComponent) ? contract.vueComponent : [contract.vueComponent]
      for (const name of names) {
        if (!(name in vueMod) || !vueMod[name]) {
          missing.push(`${contract.id}: missing ${name} in dist/vue/index.js`)
        }
        if (contract.category === 'chart' && (!(name in chartsMod) || chartsMod[name] !== vueMod[name])) {
          missing.push(`${contract.id}: missing/mismatched ${name} in dist/vue/charts.js`)
        }
      }
    }
    expect(missing).toEqual([])
  })

  it('covers every exported Vue component with a contract', async () => {
    const vueMod = await import(join(ROOT, 'dist', 'vue', 'index.js'))
    const covered = new Set(LINKY_UI_CONTRACTS.flatMap((c) => c.vueComponent))
    expect(Object.keys(vueMod).filter((name) => /^Lk[A-Z]/.test(name) && !covered.has(name))).toEqual([])
  })

  it('validates redlineRules, docPath files, contract markdown headings, and zero emoji', () => {
    const badRules: string[] = []
    const badDocs: string[] = []
    const docCache = new Map<string, string>()

    for (const contract of LINKY_UI_CONTRACTS) {
      for (const ruleId of contract.redlineRules) {
        if (!VALID_RULE_SET.has(ruleId)) badRules.push(`${contract.id}: ${ruleId}`)
      }
      const absDoc = join(ROOT, contract.docPath)
      if (!contract.docPath.startsWith('contracts/') || !existsSync(absDoc)) {
        badDocs.push(`${contract.id}: missing ${contract.docPath}`)
        continue
      }
      let doc = docCache.get(contract.docPath)
      if (doc === undefined) {
        doc = readFileSync(absDoc, 'utf8')
        docCache.set(contract.docPath, doc)
        expect(findDisallowedEmoji(doc)).toEqual([])
      }
      if (!doc.includes(`## ${contract.id}`)) {
        badDocs.push(`${contract.id}: heading not found in ${contract.docPath}`)
      }
    }
    expect(badRules).toEqual([])
    expect(badDocs).toEqual([])

    const readmeDoc = readFileSync(join(ROOT, 'contracts', 'README.md'), 'utf8')
    expect(findDisallowedEmoji(readmeDoc)).toEqual([])
  })

  it('builds dist/contracts/index.js and dist/core/lint.js without Node built-ins', async () => {
    const nodeBuiltInRe = /(?:from|import|require)\s*\(?['"](?:node:)?(?:fs|path|os|crypto|child_process|http|https|stream|buffer|util|url)['"]/
    for (const rel of ['dist/contracts/index.js', 'dist/contracts/index.d.ts', 'dist/core/lint.js', 'dist/core/lint.d.ts']) {
      const text = readFileSync(join(ROOT, rel), 'utf8')
      expect(text).not.toMatch(nodeBuiltInRe)
    }
    const distContracts = await import(join(ROOT, 'dist', 'contracts', 'index.js'))
    const distLint = await import(join(ROOT, 'dist', 'core', 'lint.js'))
    expect(distContracts.LINKY_UI_CONTRACTS).toHaveLength(EXPECTED_CONTROLS.length + EXPECTED_CHARTS.length)
    expect(typeof distContracts.getUiContract).toBe('function')
    expect(typeof distLint.lintUiSource).toBe('function')
    expect(typeof distLint.lintUiFiles).toBe('function')
    expect(typeof distLint.formatUiLintReport).toBe('function')
  })
})
