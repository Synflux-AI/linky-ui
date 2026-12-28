import { describe, expect, it } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ALL_UI_LINT_RULES } from '../src/core/lint'
import { DEFAULT_DRAWER_STACK_INSET } from '../src/core/overlayStack'
import { LINKY_TOKENS } from '../src/tokens'

const ROOT = join(import.meta.dir, '..')
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8')
const design = read('DESIGN.md')
const css = ['tokens-neutral.css', 'tokens.css', '_primitives-core.css'].map((f) => read(`src/tokens/${f}`)).join('\n')
const row = (label: string) => design.split('\n').find((line) => line.startsWith(`| ${label}`)) ?? ''

describe('DESIGN.md', () => {
  it('references only CSS variables and classes that exist', () => {
    // `--lk-primary-*` style wildcards must match at least one real variable.
    const missingVars = [...new Set(design.match(/--lk-[a-z0-9-]+/g) ?? [])]
      .filter((name) => !css.includes(name.endsWith('-') ? name : `${name}:`))
    const missingClasses = [...new Set(design.match(/\.lk-[a-z0-9_-]+/g) ?? [])]
      .filter((name) => !new RegExp(`${name.replace('.', '\\.')}(?![a-z0-9_-])`).test(css))
    expect(missingVars).toEqual([])
    expect(missingClasses).toEqual([])
  })

  it('links to existing files and contract headings, and names every redline rule', () => {
    const broken: string[] = []
    for (const [, file = '', anchor] of design.matchAll(/\]\(([^)#]+)(?:#([a-z-]+))?\)/g)) {
      if (!existsSync(join(ROOT, file))) broken.push(file)
      else if (anchor && !read(file).includes(`\n## ${anchor}\n`)) broken.push(`${file}#${anchor}`)
    }
    expect(broken).toEqual([])
    expect(ALL_UI_LINT_RULES.filter((rule) => !design.includes(rule))).toEqual([])
  })

  it('states the same values as the shipped tokens', () => {
    expect(row('主文字 `--lk-ink`')).toContain(LINKY_TOKENS.color.ink)
    expect(row('标准')).toContain(LINKY_TOKENS.size.controlH)
    expect(row('紧凑')).toContain(LINKY_TOKENS.size.controlHSm)
    expect(row(LINKY_TOKENS.radius.control)).toContain('按钮、输入框')
    expect(row(LINKY_TOKENS.radius.dialog)).toContain('弹窗')
    expect(design).toContain(`每叠一层收窄 ${DEFAULT_DRAWER_STACK_INSET}px`)
  })
})
