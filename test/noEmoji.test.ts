import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'bun:test'
import {
  DISALLOWED_UI_GLYPH_REGEX,
  EMOJI_REGEX,
  findDisallowedEmoji,
} from '../src/core/noEmoji.js'

describe('noEmoji', () => {
  it('detects system emoji and disallowed UI glyphs using Unicode escapes', () => {
    expect(EMOJI_REGEX.test('plain text')).toBe(false)
    expect(EMOJI_REGEX.test('\u{1F680}')).toBe(true)
    expect(EMOJI_REGEX.test('\u{2713}')).toBe(true)
    expect(EMOJI_REGEX.test('\u{2717}')).toBe(true)
    expect(EMOJI_REGEX.test('\u{26A0}')).toBe(true)

    expect(DISALLOWED_UI_GLYPH_REGEX.test('\u{25BE}')).toBe(true)
    expect(DISALLOWED_UI_GLYPH_REGEX.test('\u{25B8}')).toBe(true)
    expect(DISALLOWED_UI_GLYPH_REGEX.test('safe-label')).toBe(false)

    const sample = `ok line\nstatus \u{2713} and caret \u{25BE}\n`
    const matches = findDisallowedEmoji(sample)
    expect(matches).toHaveLength(2)
    expect(matches[0]).toMatchObject({ line: 2, column: 8, codePoint: 'U+2713' })
    expect(matches[1]).toMatchObject({ line: 2, column: 20, codePoint: 'U+25BE' })
  })

  it('finds zero disallowed glyphs across src/', () => {
    const srcRoot = join(process.cwd(), 'src')
    const offenders: string[] = []
    for (const relPath of readdirSync(srcRoot, { recursive: true }) as string[]) {
      if (!/\.(ts|css)$/.test(relPath)) continue
      const content = readFileSync(join(srcRoot, relPath), 'utf8')
      for (const hit of findDisallowedEmoji(content)) {
        offenders.push(`${relPath}:${hit.line}:${hit.column} ${hit.codePoint}`)
      }
    }
    expect(offenders).toEqual([])
  })
})
