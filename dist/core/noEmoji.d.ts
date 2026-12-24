/** Matches system emoji and dingbat presentation characters via Unicode escapes only. */
export declare const EMOJI_REGEX: RegExp;
/** Extends EMOJI_REGEX with geometric triangle glyphs commonly misused as UI carets. */
export declare const DISALLOWED_UI_GLYPH_REGEX: RegExp;
export interface DisallowedGlyphMatch {
    line: number;
    column: number;
    glyph: string;
    codePoint: string;
    lineText: string;
}
/** Returns every disallowed emoji or UI glyph found in `text` with 1-based line and column. */
export declare function findDisallowedEmoji(text: string): DisallowedGlyphMatch[];
