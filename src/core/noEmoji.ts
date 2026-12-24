/** Matches system emoji and dingbat presentation characters via Unicode escapes only. */
export const EMOJI_REGEX =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2B50}\u{2B55}\u{FE0F}]/u

/** Extends EMOJI_REGEX with geometric triangle glyphs commonly misused as UI carets. */
export const DISALLOWED_UI_GLYPH_REGEX =
  /[\u{1F300}-\u{1FAFF}\u{25B2}-\u{25C5}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2B50}\u{2B55}\u{FE0F}]/u

export interface DisallowedGlyphMatch {
  line: number
  column: number
  glyph: string
  codePoint: string
  lineText: string
}

/** Returns every disallowed emoji or UI glyph found in `text` with 1-based line and column. */
export function findDisallowedEmoji(text: string): DisallowedGlyphMatch[] {
  const matches: DisallowedGlyphMatch[] = []
  const lines = text.split('\n')

  for (let i = 0; i < lines.length; i += 1) {
    const lineText = lines[i] ?? ''
    const lineRegex = new RegExp(DISALLOWED_UI_GLYPH_REGEX.source, 'gu')
    let match: RegExpExecArray | null
    while ((match = lineRegex.exec(lineText)) !== null) {
      const glyph = match[0]
      const cp = glyph.codePointAt(0)
      const codePoint = cp === undefined ? '' : `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`
      matches.push({
        line: i + 1,
        column: match.index + 1,
        glyph,
        codePoint,
        lineText,
      })
    }
  }

  return matches
}
