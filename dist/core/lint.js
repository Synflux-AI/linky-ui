import { findDisallowedEmoji } from './noEmoji.js';
export const ALL_UI_LINT_RULES = [
    'no-emoji',
    'no-pure-black',
    'no-single-side-accent-border',
    'no-rounded-full-refresh',
    'no-status-dot-pill',
    'no-gradient-glow',
    'no-brand-hex-leak',
];
const VALID_RULE_SET = new Set(ALL_UI_LINT_RULES);
const VOID_HTML_TAGS = new Set([
    'area',
    'base',
    'br',
    'col',
    'embed',
    'hr',
    'img',
    'input',
    'link',
    'meta',
    'param',
    'source',
    'track',
    'wbr',
]);
/* linky-ui-lint-ignore-start no-pure-black no-single-side-accent-border no-rounded-full-refresh no-status-dot-pill no-gradient-glow no-brand-hex-leak */
const PURE_BLACK_HEX_RE = /(?<![a-zA-Z0-9_-])#(?:000000(?:ff)?|000f|000)(?![0-9a-fA-F])/gi;
const PURE_BLACK_RGB_RE = /\brgba?\(\s*0(?:\.0+)?\s*(?:,\s*0(?:\.0+)?\s*,\s*0(?:\.0+)?(?:\s*,\s*(?:1(?:\.0+)?|100%))?|\s+0(?:\.0+)?\s+0(?:\.0+)?(?:\s*\/\s*(?:1(?:\.0+)?|100%))?)\s*\)/gi;
const PURE_BLACK_TW_RE = /(?<![a-zA-Z0-9_-])(?:text|bg|border)-black(?:\/100)?(?![a-zA-Z0-9_/-])/g;
const ACCENT_BORDER_TW_RE = /(?<![a-zA-Z0-9_-])border-[lrse]-(?:(?:[2-9]|[1-9]\d+)(?![a-zA-Z0-9_-])|\[(?:(?:[2-9](?:\.\d+)?|[1-9]\d+(?:\.\d+)?)px|(?:0\.(?:125|[2-9]\d*)|[1-9]\d*(?:\.\d+)?)rem)\])/g;
const ACCENT_BORDER_CSS_RE = /\b(?:border-(?:left|right|inline-start|inline-end)(?:-width)?|border(?:Left|Right|InlineStart|InlineEnd)(?:Width)?)\s*:\s*['"]?(?:(?:[2-9](?:\.\d+)?|[1-9]\d+(?:\.\d+)?)px|(?:0\.(?:125|[2-9]\d*)|[1-9]\d*(?:\.\d+)?)rem)\b/g;
const ROUNDED_FULL_TW_RE = /(?<![a-zA-Z0-9_-])rounded-full(?![a-zA-Z0-9_-])/g;
const ROUNDED_FULL_CSS_RE = /border-radius\s*:\s*(?:9999px|999px|50%|100%)/gi;
const ROUNDED_FULL_JSX_RE = /\bborderRadius\s*:\s*(?:['"](?:9999px|999px|50%|100%)['"]|9999\b|999\b)/g;
const ROUNDED_FULL_APPLY_RE = /@apply[^;]*\brounded-full\b/gi;
const REFRESH_TOKEN_RE = /refresh|刷新|\breload\b/i;
const SPINNER_GUARD_RE = /lk-spinner|animate-spin|spinner|border-[trbl]-transparent/i;
const DOT_TRACK_GUARD_RE = /\brole\s*(?:=\s*(?:\{\s*)?|:\s*)['"]progressbar['"]/i;
const DOT_TW_SQUARE_RE = /(?<![a-zA-Z0-9_-])size-(?:1|1\.5|2|2\.5|\[(?:[4-9]|10)px\])(?![a-zA-Z0-9_./-])/;
const DOT_TW_W_RE = /(?<![a-zA-Z0-9_-])w-(?:1|1\.5|2|2\.5|\[(?:[4-9]|10)px\])(?![a-zA-Z0-9_./-])/;
const DOT_TW_H_RE = /(?<![a-zA-Z0-9_-])h-(?:1|1\.5|2|2\.5|\[(?:[4-9]|10)px\])(?![a-zA-Z0-9_./-])/;
const DOT_CSS_W_RE = /(?:^|[\s;"'{,])width\s*:\s*(?:['"]?(?:[4-9]|10)px['"]?|(?:[4-9]|10)(?=\s*[,}]))/i;
const DOT_CSS_H_RE = /(?:^|[\s;"'{,])height\s*:\s*(?:['"]?(?:[4-9]|10)px['"]?|(?:[4-9]|10)(?=\s*[,}]))/i;
const DOT_CONTAINER_RE = /\b(?:badge|pill|status|chip)\b|lk-badge|LkBadge|lk-filter-bar__chip/i;
const DOT_SELF_RE = /status[-_]?dot|badge[-_]?dot|pill[-_]?dot|\b(?:badge|pill|status)\b/i;
const DOT_JS_CONTAINER_RE = /lk-badge|LkBadge|status[-_]?pill|status[-_]?dot|badge[-_]?dot|pill[-_]?dot/i;
const GRADIENT_RE = /(?<![a-zA-Z0-9_-])(?:bg-(?:gradient|linear)-to-|(?:\brepeating-)?(?:linear|radial|conic)-gradient\s*\()/gi;
const MASK_PROP_RE = /(?<![a-zA-Z0-9_-])(?:(['"])(?:-webkit-)?mask(?:-image)?\1|(?:-webkit-)?mask(?:-image)?|(?:Webkit|webkit)Mask(?:Image)?|maskImage)\s*:/g;
const MASK_GRADIENT_FN_RE = /(?<![a-zA-Z0-9_-])(?:repeating-)?(?:linear|radial|conic)-gradient\s*\(/gi;
const BRAND_HEX_RE = /(?<![a-zA-Z0-9_-])#(?:f0f1fa|dee1f4|bdc3e8|979fdb|6c78cc|4f5ec2|3e4ebc|3745a6|313d90|293378|20275a)(?![0-9a-fA-F])/gi;
const NON_NEUTRAL_IMPORT_RE = /(?<![a-zA-Z0-9_/-])@linky\/ui\/(?:tokens|theme|primitives|vue)\.css(?![a-zA-Z0-9_.-])/g;
const NON_NEUTRAL_JS_IMPORT_RE = /(?<![a-zA-Z0-9_/-])@linky\/ui\/(?:core\/palette|tokens)(?![a-zA-Z0-9_./-])/g;
const CSS_MODULE_NAMED_IMPORT_RE = /\b(?:import|export)\s*(?:type\s+)?\{([^}]*)\}\s*from\s*['"]@linky\/ui\/css['"]/g;
const CSS_MODULE_DESTRUCTURE_RE = /\{([^}]*)\}\s*=\s*(?:await\s+)?(?:import|require)\s*\(\s*['"]@linky\/ui\/css['"]\s*\)/g;
const NON_NEUTRAL_CSS_EXPORTS = {
    TOKENS_CSS: 'TOKENS_NEUTRAL_CSS',
    THEME_CSS: 'THEME_NEUTRAL_CSS',
    PRIMITIVES_CSS: 'PRIMITIVES_NEUTRAL_CSS',
};
const REGEX_PREFIX_KEYWORDS = new Set([
    'return',
    'case',
    'throw',
    'typeof',
    'void',
    'delete',
    'in',
    'instanceof',
    'new',
    'of',
    'yield',
    'await',
    'else',
    'do',
]);
const RULE_MESSAGES = {
    'no-emoji': 'Disallowed emoji or UI dingbat glyph; use inline SVG icons instead.',
    'no-pure-black': 'Avoid opaque pure black (#000 / #000000 / rgb(0, 0, 0) / *-black); use --lk-ink-strong.',
    'no-single-side-accent-border': 'Avoid thick single-side accent borders; use uniform 1px 4-side borders.',
    'no-rounded-full-refresh': 'Avoid rounded-full refresh buttons; use rectangular --lk-radius-control (6px).',
    'no-status-dot-pill': 'Avoid circular status dots inside badges, pills, or chips; use flat text badges.',
    'no-gradient-glow': 'Avoid gradients in SaaS UI chrome; use flat solid surface and ink tokens.',
    'no-brand-hex-leak': 'Avoid hardcoded Linky brand primary hexes or non-neutral entries in multi-brand mode.',
};
/* linky-ui-lint-ignore-end no-pure-black no-single-side-accent-border no-rounded-full-refresh no-status-dot-pill no-gradient-glow no-brand-hex-leak */
const DIRECTIVE_RE = /linky-ui-lint-ignore-(next-line|start|end)\b([^\n]*)|linky-ui-lint-ignore\b([^\n]*)/g;
const SCRIPT_STYLE_BLOCK_RE = /<(script|style)\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi;
function detectFileKind(filePath) {
    const lower = filePath.toLowerCase();
    if (/\.(css|scss|less)$/.test(lower))
        return 'css';
    if (/\.(vue|html|htm|svg)$/.test(lower))
        return 'markup';
    return 'script';
}
function isJsxFile(filePath) {
    return /\.(tsx|jsx)$/i.test(filePath);
}
function globToRegExp(pattern) {
    let out = '^';
    for (let i = 0; i < pattern.length; i += 1) {
        const ch = pattern[i];
        if (ch === '*') {
            if (pattern[i + 1] === '*') {
                if (pattern[i + 2] === '/') {
                    out += '(?:.*/)?';
                    i += 2;
                }
                else {
                    out += '.*';
                    i += 1;
                }
            }
            else {
                out += '[^/]*';
            }
        }
        else if (ch === '?') {
            out += '[^/]';
        }
        else if (/[.+^${}()|[\]\\]/.test(ch)) {
            out += `\\${ch}`;
        }
        else {
            out += ch;
        }
    }
    out += '$';
    return new RegExp(out);
}
function isExcludedPath(filePath, matchers) {
    if (!matchers || matchers.length === 0)
        return false;
    const norm = filePath.replace(/\\/g, '/');
    const baseIdx = norm.lastIndexOf('/');
    const basename = baseIdx === -1 ? norm : norm.slice(baseIdx + 1);
    for (const matcher of matchers) {
        if (typeof matcher === 'function') {
            if (matcher(norm))
                return true;
        }
        else if (matcher instanceof RegExp) {
            if (matcher.test(norm))
                return true;
        }
        else {
            const clean = matcher.replace(/\\/g, '/');
            if (clean.includes('*') || clean.includes('?')) {
                const re = globToRegExp(clean);
                const target = clean.includes('/') ? norm : basename;
                if (re.test(target))
                    return true;
            }
            else if (norm.includes(clean)) {
                return true;
            }
        }
    }
    return false;
}
function buildLineOffsets(text) {
    const offsets = [0];
    for (let i = 0; i < text.length; i += 1) {
        if (text.charCodeAt(i) === 10)
            offsets.push(i + 1);
    }
    return offsets;
}
function indexToLineCol(index, lineOffsets) {
    let lo = 0;
    let hi = lineOffsets.length - 1;
    while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if ((lineOffsets[mid] ?? 0) <= index)
            lo = mid + 1;
        else
            hi = mid - 1;
    }
    const lineIdx = Math.max(0, hi);
    const lineStart = lineOffsets[lineIdx] ?? 0;
    return { line: lineIdx + 1, column: index - lineStart + 1 };
}
function blankRange(chars, start, end) {
    for (let i = start; i < end; i += 1) {
        if (chars[i] !== '\n')
            chars[i] = ' ';
    }
}
function isWordLike(ch) {
    return ch !== undefined && /[A-Za-z0-9]/.test(ch);
}
function maskCssRange(source, startOffset, endOffset, chars, comments) {
    let i = startOffset;
    while (i < endOffset) {
        const ch = source[i];
        const next = source[i + 1];
        if (ch === "'" || ch === '"') {
            const quote = ch;
            i += 1;
            while (i < endOffset) {
                if (source[i] === '\\' && i + 1 < endOffset) {
                    i += 2;
                    continue;
                }
                if (source[i] === '\n')
                    break;
                if (source[i] === quote) {
                    i += 1;
                    break;
                }
                i += 1;
            }
            continue;
        }
        if (ch === '/' && next === '*') {
            const closeIdx = source.indexOf('*/', i + 2);
            const commentEnd = closeIdx !== -1 && closeIdx + 2 <= endOffset ? closeIdx + 2 : endOffset;
            const bodyEnd = closeIdx !== -1 && closeIdx + 2 <= endOffset ? closeIdx : endOffset;
            comments.push({ start: i, end: commentEnd, body: source.slice(i + 2, bodyEnd) });
            blankRange(chars, i, commentEnd);
            i = commentEnd;
            continue;
        }
        i += 1;
    }
}
function tryScanRegexLiteral(source, start, endOffset) {
    let j = start + 1;
    let inCharClass = false;
    while (j < endOffset) {
        const ch = source[j];
        if (ch === '\n')
            return -1;
        if (ch === '\\') {
            if (j + 1 >= endOffset || source[j + 1] === '\n')
                return -1;
            j += 2;
            continue;
        }
        if (ch === '[') {
            inCharClass = true;
            j += 1;
            continue;
        }
        if (ch === ']') {
            inCharClass = false;
            j += 1;
            continue;
        }
        if (ch === '/' && !inCharClass) {
            j += 1;
            while (j < endOffset && /[a-zA-Z]/.test(source[j]))
                j += 1;
            return j;
        }
        j += 1;
    }
    return -1;
}
function maskJsRange(source, startOffset, endOffset, chars, comments, allowContractions) {
    let i = startOffset;
    let canStartRegex = true;
    while (i < endOffset) {
        const ch = source[i];
        const next = source[i + 1];
        if (/\s/.test(ch)) {
            i += 1;
            continue;
        }
        if (ch === '"' || (ch === "'" && (!allowContractions || !isWordLike(source[i - 1])))) {
            const quote = ch;
            i += 1;
            while (i < endOffset) {
                if (source[i] === '\\' && i + 1 < endOffset) {
                    i += 2;
                    continue;
                }
                if (source[i] === '\n')
                    break;
                if (source[i] === quote) {
                    i += 1;
                    break;
                }
                i += 1;
            }
            canStartRegex = false;
            continue;
        }
        if (ch === '`') {
            i += 1;
            while (i < endOffset) {
                if (source[i] === '\\' && i + 1 < endOffset) {
                    i += 2;
                    continue;
                }
                if (source[i] === '`') {
                    i += 1;
                    break;
                }
                i += 1;
            }
            canStartRegex = false;
            continue;
        }
        if (ch === '/' && next === '/') {
            if (source[i - 1] === ':') {
                i += 2;
                continue;
            }
            const nlIdx = source.indexOf('\n', i + 2);
            const commentEnd = nlIdx !== -1 && nlIdx < endOffset ? nlIdx : endOffset;
            comments.push({ start: i, end: commentEnd, body: source.slice(i + 2, commentEnd) });
            blankRange(chars, i, commentEnd);
            i = commentEnd;
            continue;
        }
        if (ch === '/' && next === '*') {
            const closeIdx = source.indexOf('*/', i + 2);
            const commentEnd = closeIdx !== -1 && closeIdx + 2 <= endOffset ? closeIdx + 2 : endOffset;
            const bodyEnd = closeIdx !== -1 && closeIdx + 2 <= endOffset ? closeIdx : endOffset;
            comments.push({ start: i, end: commentEnd, body: source.slice(i + 2, bodyEnd) });
            blankRange(chars, i, commentEnd);
            i = commentEnd;
            continue;
        }
        if (ch === '<' && next === '/') {
            i += 2;
            canStartRegex = false;
            continue;
        }
        if (ch === '=') {
            if (next === '>') {
                i += 2;
                canStartRegex = true;
                continue;
            }
            i += 1;
            canStartRegex = true;
            continue;
        }
        if ((ch === '+' && next === '+') || (ch === '-' && next === '-')) {
            i += 2;
            canStartRegex = false;
            continue;
        }
        if (ch === '/') {
            if (canStartRegex) {
                const regexEnd = tryScanRegexLiteral(source, i, endOffset);
                if (regexEnd !== -1) {
                    i = regexEnd;
                    canStartRegex = false;
                    continue;
                }
            }
            i += 1;
            canStartRegex = true;
            continue;
        }
        if (/[A-Za-z_$]/.test(ch)) {
            const wordStart = i;
            i += 1;
            while (i < endOffset && /[A-Za-z0-9_$]/.test(source[i]))
                i += 1;
            const word = source.slice(wordStart, i);
            canStartRegex = REGEX_PREFIX_KEYWORDS.has(word);
            continue;
        }
        if (/[0-9]/.test(ch)) {
            i += 1;
            while (i < endOffset && /[0-9a-fA-FxXoObBn._]/.test(source[i]))
                i += 1;
            canStartRegex = false;
            continue;
        }
        if (ch === '>' || ch === ')' || ch === ']' || ch === '}') {
            i += 1;
            canStartRegex = false;
            continue;
        }
        if ('([{,;?:!&|^~*%<+-'.includes(ch)) {
            i += 1;
            canStartRegex = true;
            continue;
        }
        i += 1;
        canStartRegex = false;
    }
}
function maskHtmlRange(source, startOffset, endOffset, chars, comments) {
    let i = startOffset;
    while (i < endOffset) {
        if (source.startsWith('<!--', i)) {
            const closeIdx = source.indexOf('-->', i + 4);
            const commentEnd = closeIdx !== -1 && closeIdx + 3 <= endOffset ? closeIdx + 3 : endOffset;
            const bodyEnd = closeIdx !== -1 && closeIdx + 3 <= endOffset ? closeIdx : endOffset;
            comments.push({ start: i, end: commentEnd, body: source.slice(i + 4, bodyEnd) });
            blankRange(chars, i, commentEnd);
            i = commentEnd;
            continue;
        }
        i += 1;
    }
}
function maskSource(content, filePath) {
    const normalized = content.replace(/\r\n?/g, '\n');
    const chars = Array.from(normalized);
    const comments = [];
    const segments = [];
    const kind = detectFileKind(filePath);
    if (kind === 'css') {
        maskCssRange(normalized, 0, normalized.length, chars, comments);
        segments.push({ kind: 'css', start: 0, end: normalized.length });
    }
    else if (kind === 'markup') {
        let cursor = 0;
        SCRIPT_STYLE_BLOCK_RE.lastIndex = 0;
        let match;
        while ((match = SCRIPT_STYLE_BLOCK_RE.exec(normalized)) !== null) {
            const blockStart = match.index;
            const tagName = (match[1] ?? '').toLowerCase();
            const openEnd = normalized.indexOf('>', blockStart);
            if (openEnd === -1)
                continue;
            const contentStart = openEnd + 1;
            const contentEnd = contentStart + (match[3] ?? '').length;
            const blockEnd = blockStart + match[0].length;
            if (cursor < contentStart) {
                maskHtmlRange(normalized, cursor, contentStart, chars, comments);
                segments.push({ kind: 'markup', start: cursor, end: contentStart });
            }
            if (tagName === 'style') {
                maskCssRange(normalized, contentStart, contentEnd, chars, comments);
                segments.push({ kind: 'css', start: contentStart, end: contentEnd });
            }
            else {
                maskJsRange(normalized, contentStart, contentEnd, chars, comments, true);
                segments.push({ kind: 'script', start: contentStart, end: contentEnd });
            }
            cursor = contentEnd;
            if (contentEnd < blockEnd) {
                segments.push({ kind: 'markup', start: contentEnd, end: blockEnd });
                cursor = blockEnd;
            }
        }
        if (cursor < normalized.length) {
            maskHtmlRange(normalized, cursor, normalized.length, chars, comments);
            segments.push({ kind: 'markup', start: cursor, end: normalized.length });
        }
    }
    else {
        maskJsRange(normalized, 0, normalized.length, chars, comments, isJsxFile(filePath));
        segments.push({ kind: 'script', start: 0, end: normalized.length });
    }
    const masked = chars.join('');
    const lines = normalized.split('\n');
    const lineOffsets = buildLineOffsets(normalized);
    return { normalized, masked, lines, lineOffsets, comments, segments };
}
function parseRuleList(raw) {
    const beforeReason = raw.split('--')[0] ?? '';
    const tokens = beforeReason
        .split(/[\s,]+/)
        .map((t) => t.trim())
        .filter(Boolean);
    if (tokens.length === 0)
        return 'all';
    if (tokens.includes('*') || tokens.includes('all'))
        return 'all';
    const rules = new Set();
    for (const token of tokens) {
        if (VALID_RULE_SET.has(token))
            rules.add(token);
    }
    return rules.size > 0 ? rules : null;
}
function addRuleSetEntry(allSet, ruleMap, line, rules) {
    if (rules === 'all') {
        allSet.add(line);
        return;
    }
    let existing = ruleMap.get(line);
    if (!existing) {
        existing = new Set();
        ruleMap.set(line, existing);
    }
    for (const r of rules)
        existing.add(r);
}
function parseIgnoreDirectives(comments, lineOffsets, totalLines) {
    const directives = {
        inlineAll: new Set(),
        inlineRules: new Map(),
        nextLineAll: new Set(),
        nextLineRules: new Map(),
        blockRanges: [],
    };
    const openBlocks = [];
    for (const comment of comments) {
        const startLine = indexToLineCol(comment.start, lineOffsets).line;
        const endLine = indexToLineCol(Math.max(comment.start, comment.end - 1), lineOffsets).line;
        DIRECTIVE_RE.lastIndex = 0;
        let match;
        while ((match = DIRECTIVE_RE.exec(comment.body)) !== null) {
            const kind = match[1];
            const tail = (kind ? match[2] : match[3]) ?? '';
            const parsed = parseRuleList(tail);
            if (!parsed)
                continue;
            if (kind === 'next-line') {
                const targetLine = endLine + 1;
                if (targetLine <= totalLines) {
                    addRuleSetEntry(directives.inlineAll, directives.inlineRules, targetLine, parsed);
                    addRuleSetEntry(directives.nextLineAll, directives.nextLineRules, targetLine, parsed);
                }
            }
            else if (kind === 'start') {
                openBlocks.push({ startLine, rules: parsed });
            }
            else if (kind === 'end') {
                if (parsed === 'all') {
                    for (const block of openBlocks) {
                        directives.blockRanges.push({ startLine: block.startLine, endLine, rules: block.rules });
                    }
                    openBlocks.length = 0;
                }
                else {
                    for (let i = openBlocks.length - 1; i >= 0; i -= 1) {
                        const block = openBlocks[i];
                        if (block.rules === 'all')
                            continue;
                        let matched = false;
                        for (const rule of parsed) {
                            if (block.rules.delete(rule))
                                matched = true;
                        }
                        if (matched) {
                            directives.blockRanges.push({ startLine: block.startLine, endLine, rules: parsed });
                            if (block.rules.size === 0)
                                openBlocks.splice(i, 1);
                        }
                    }
                }
            }
            else {
                for (let line = startLine; line <= endLine; line += 1) {
                    addRuleSetEntry(directives.inlineAll, directives.inlineRules, line, parsed);
                }
            }
        }
    }
    for (const block of openBlocks) {
        directives.blockRanges.push({ startLine: block.startLine, endLine: totalLines, rules: block.rules });
    }
    return directives;
}
function isSuppressed(directives, line, ruleId) {
    if (directives.inlineAll.has(line))
        return true;
    if (directives.inlineRules.get(line)?.has(ruleId))
        return true;
    for (const range of directives.blockRanges) {
        if (line >= range.startLine && line <= range.endLine) {
            if (range.rules === 'all' || range.rules.has(ruleId))
                return true;
        }
    }
    return false;
}
function scanOpeningTags(text, rangeStart, rangeEnd) {
    const tags = [];
    let i = rangeStart;
    while (i < rangeEnd) {
        if (text[i] !== '<') {
            i += 1;
            continue;
        }
        const next = text[i + 1];
        if (next === '/') {
            const nameMatch = /^<\/([A-Za-z][A-Za-z0-9_.:-]*)\s*>/.exec(text.slice(i, Math.min(rangeEnd, i + 128)));
            if (nameMatch) {
                const raw = nameMatch[0];
                tags.push({
                    name: nameMatch[1],
                    start: i,
                    end: i + raw.length,
                    raw,
                    selfClosing: false,
                    isClosing: true,
                });
                i += raw.length;
                continue;
            }
            i += 1;
            continue;
        }
        if (!next || !/[A-Za-z]/.test(next)) {
            i += 1;
            continue;
        }
        const prev = text[i - 1];
        if (prev && /[A-Za-z0-9_$]/.test(prev)) {
            i += 1;
            continue;
        }
        const nameMatch = /^<([A-Za-z][A-Za-z0-9_.:-]*)(?=[\s/>])/.exec(text.slice(i, Math.min(rangeEnd, i + 128)));
        if (!nameMatch) {
            i += 1;
            continue;
        }
        let j = i + nameMatch[0].length;
        let braceDepth = 0;
        let quote = null;
        let foundEnd = -1;
        while (j < rangeEnd) {
            const ch = text[j];
            if (quote) {
                if (ch === '\\' && j + 1 < rangeEnd) {
                    j += 2;
                    continue;
                }
                if (ch === quote)
                    quote = null;
                j += 1;
                continue;
            }
            if (ch === '"' || ch === '`' || (ch === "'" && !isWordLike(text[j - 1]))) {
                quote = ch;
                j += 1;
                continue;
            }
            if (ch === '{') {
                braceDepth += 1;
                j += 1;
                continue;
            }
            if (ch === '}' && braceDepth > 0) {
                braceDepth -= 1;
                j += 1;
                continue;
            }
            if (ch === '>' && braceDepth === 0) {
                foundEnd = j + 1;
                break;
            }
            j += 1;
        }
        if (foundEnd === -1) {
            i += 1;
            continue;
        }
        const raw = text.slice(i, foundEnd);
        const selfClosing = raw.trimEnd().endsWith('/>') || VOID_HTML_TAGS.has(nameMatch[1].toLowerCase());
        tags.push({
            name: nameMatch[1],
            start: i,
            end: foundEnd,
            raw,
            selfClosing,
            isClosing: false,
        });
        i = foundEnd;
    }
    return tags;
}
function isButtonLikeTag(tag) {
    if (/^(?:button|(?:lk|base|icon|refresh)-?button|lk-?refresh-?button)$/i.test(tag.name)) {
        return true;
    }
    return tag.name.toLowerCase() === 'a' && /\brole\s*=\s*['"]button['"]/i.test(tag.raw);
}
function buildElementScopes(tags, segmentEnd) {
    const scopes = [];
    const stack = [];
    for (const tag of tags) {
        if (tag.isClosing) {
            const targetName = tag.name.toLowerCase();
            for (let i = stack.length - 1; i >= 0; i -= 1) {
                const scopeIdx = stack[i];
                if (scopes[scopeIdx].openTag.name.toLowerCase() === targetName) {
                    scopes[scopeIdx].elementEnd = tag.end;
                    stack.splice(i);
                    break;
                }
            }
            continue;
        }
        const idx = scopes.length;
        scopes.push({ openTag: tag, elementEnd: tag.selfClosing ? tag.end : segmentEnd });
        if (!tag.selfClosing)
            stack.push(idx);
    }
    return scopes;
}
function scanJsButtonCalls(text, rangeStart, rangeEnd) {
    const calls = [];
    const callRe = /\b(?:h|createElement)\s*\(\s*(?:['"](?:button|Lk(?:Refresh)?Button|BaseButton|IconButton)['"]|(?:Lk(?:Refresh)?Button|BaseButton|IconButton)\b)/g;
    const slice = text.slice(rangeStart, rangeEnd);
    let match;
    while ((match = callRe.exec(slice)) !== null) {
        const start = rangeStart + match.index;
        const openParen = text.indexOf('(', start);
        if (openParen === -1 || openParen >= rangeEnd)
            continue;
        let depth = 0;
        let quote = null;
        let i = openParen;
        let end = -1;
        while (i < rangeEnd) {
            const ch = text[i];
            if (quote) {
                if (ch === '\\' && i + 1 < rangeEnd) {
                    i += 2;
                    continue;
                }
                if (ch === quote)
                    quote = null;
                i += 1;
                continue;
            }
            if (ch === '"' || ch === "'" || ch === '`') {
                quote = ch;
                i += 1;
                continue;
            }
            if (ch === '(')
                depth += 1;
            else if (ch === ')') {
                depth -= 1;
                if (depth === 0) {
                    end = i + 1;
                    break;
                }
            }
            i += 1;
        }
        if (end !== -1) {
            calls.push({ start, end, raw: text.slice(start, end) });
        }
    }
    return calls;
}
function scanCssDeclarationBlocks(text, rangeStart, rangeEnd) {
    const blocks = [];
    let i = rangeStart;
    while (i < rangeEnd) {
        const open = text.indexOf('{', i);
        if (open === -1 || open >= rangeEnd)
            break;
        const nextOpen = text.indexOf('{', open + 1);
        const close = text.indexOf('}', open + 1);
        if (close === -1 || close >= rangeEnd)
            break;
        if (nextOpen !== -1 && nextOpen < close) {
            i = open + 1;
            continue;
        }
        let selStart = open - 1;
        while (selStart >= rangeStart) {
            const ch = text[selStart];
            if (ch === '}' || ch === '{' || ch === ';') {
                selStart += 1;
                break;
            }
            selStart -= 1;
        }
        if (selStart < rangeStart)
            selStart = rangeStart;
        const selector = text.slice(selStart, open).trim();
        const body = text.slice(open + 1, close);
        blocks.push({ selector, body, bodyStart: open + 1 });
        i = close + 1;
    }
    return blocks;
}
function collectMaskGradientRanges(masked) {
    const ranges = [];
    const propRe = new RegExp(MASK_PROP_RE.source, MASK_PROP_RE.flags);
    let match;
    while ((match = propRe.exec(masked)) !== null) {
        // Only allow CSS/object/attribute/Tailwind/string boundaries immediately before a mask property name.
        let prevIdx = match.index - 1;
        while (prevIdx >= 0 && /\s/.test(masked[prevIdx]))
            prevIdx -= 1;
        if (prevIdx >= 0 && !'{;,["\'`'.includes(masked[prevIdx]))
            continue;
        const afterColon = match.index + match[0].length;
        let valueStart = afterColon;
        let valueEnd = -1;
        if (masked[match.index - 1] === '[') {
            let bracketDepth = 1;
            let parenDepth = 0;
            for (let i = afterColon; i < masked.length; i += 1) {
                const ch = masked[i];
                if (/\s/.test(ch) || ch === "'" || ch === '"' || ch === '`' || ch === ';' || (parenDepth === 0 && ch === ':')) {
                    valueEnd = -1;
                    break;
                }
                if (ch === '(')
                    parenDepth += 1;
                else if (ch === ')' && parenDepth > 0)
                    parenDepth -= 1;
                else if (ch === '[')
                    bracketDepth += 1;
                else if (ch === ']') {
                    bracketDepth -= 1;
                    if (bracketDepth === 0) {
                        valueEnd = i;
                        break;
                    }
                }
            }
            if (valueEnd === -1)
                continue;
        }
        else {
            let wsIdx = afterColon;
            while (wsIdx < masked.length && /\s/.test(masked[wsIdx]))
                wsIdx += 1;
            const firstChar = masked[wsIdx];
            if (firstChar === "'" || firstChar === '"' || firstChar === '`') {
                const quote = firstChar;
                valueStart = wsIdx + 1;
                for (let i = valueStart; i < masked.length; i += 1) {
                    const ch = masked[i];
                    if (ch === '\\' && i + 1 < masked.length) {
                        i += 1;
                        continue;
                    }
                    if (ch === quote) {
                        valueEnd = i;
                        break;
                    }
                }
                if (valueEnd === -1)
                    continue;
            }
            else {
                let parenDepth = 0;
                valueEnd = masked.length;
                for (let i = afterColon; i < masked.length; i += 1) {
                    const ch = masked[i];
                    if (ch === '(')
                        parenDepth += 1;
                    else if (ch === ')' && parenDepth > 0)
                        parenDepth -= 1;
                    else if (ch === ';' ||
                        ch === '}' ||
                        (parenDepth === 0 && (ch === '"' || ch === "'" || ch === '`' || ch === ':' || ch === '['))) {
                        valueEnd = i;
                        break;
                    }
                }
            }
        }
        const valueSlice = masked.slice(valueStart, valueEnd);
        const gradRe = new RegExp(MASK_GRADIENT_FN_RE.source, MASK_GRADIENT_FN_RE.flags);
        let gradMatch;
        while ((gradMatch = gradRe.exec(valueSlice)) !== null) {
            const gradStart = valueStart + gradMatch.index;
            const openParen = gradStart + gradMatch[0].length - 1;
            let depth = 0;
            let closeIdx = -1;
            for (let i = openParen; i < valueEnd; i += 1) {
                const ch = masked[i];
                if (ch === '(')
                    depth += 1;
                else if (ch === ')') {
                    depth -= 1;
                    if (depth === 0) {
                        closeIdx = i;
                        break;
                    }
                }
            }
            if (closeIdx === -1)
                break;
            ranges.push({ start: gradStart, end: closeIdx + 1 });
            gradRe.lastIndex = closeIdx + 1 - valueStart;
        }
    }
    return ranges;
}
function isOffsetInRanges(offset, ranges) {
    for (const r of ranges) {
        if (offset >= r.start && offset < r.end)
            return true;
    }
    return false;
}
function isDotSizeMatch(raw) {
    const hasTwDotSize = DOT_TW_SQUARE_RE.test(raw) || (DOT_TW_W_RE.test(raw) && DOT_TW_H_RE.test(raw));
    const hasCssDotSize = DOT_CSS_W_RE.test(raw) && DOT_CSS_H_RE.test(raw);
    return hasTwDotSize || hasCssDotSize;
}
function findDotMatchOffset(raw) {
    if (DOT_TRACK_GUARD_RE.test(raw))
        return null;
    if (!isDotSizeMatch(raw))
        return null;
    for (const pattern of [ROUNDED_FULL_TW_RE, ROUNDED_FULL_CSS_RE, ROUNDED_FULL_JSX_RE]) {
        const re = new RegExp(pattern.source, pattern.flags);
        const match = re.exec(raw);
        if (match)
            return match.index;
    }
    return null;
}
/** Lints a single source string against @linky/ui deterministic design redlines. */
export function lintUiSource(content, filePath, options = {}) {
    if (isExcludedPath(filePath, options.excludePaths))
        return [];
    const disabled = new Set(options.disabledRules ?? []);
    const isRuleEnabled = (ruleId) => {
        if (disabled.has(ruleId))
            return false;
        if (ruleId === 'no-brand-hex-leak')
            return options.multiBrand === true;
        return true;
    };
    const severityOf = (ruleId) => options.severities?.[ruleId] ?? 'error';
    const source = maskSource(content, filePath);
    const directives = parseIgnoreDirectives(source.comments, source.lineOffsets, source.lines.length);
    const segmentTags = new Map();
    for (const seg of source.segments) {
        if (seg.kind === 'markup' || (seg.kind === 'script' && isJsxFile(filePath))) {
            const tags = scanOpeningTags(source.masked, seg.start, seg.end);
            segmentTags.set(seg, tags);
            for (const tag of tags) {
                if (tag.isClosing)
                    continue;
                const openStartLine = indexToLineCol(tag.start, source.lineOffsets).line;
                const openEndLine = indexToLineCol(Math.max(tag.start, tag.end - 1), source.lineOffsets).line;
                if (openStartLine >= openEndLine)
                    continue;
                if (directives.nextLineAll.has(openStartLine)) {
                    directives.blockRanges.push({ startLine: openStartLine, endLine: openEndLine, rules: 'all' });
                }
                const rulesForTag = directives.nextLineRules.get(openStartLine);
                if (rulesForTag && rulesForTag.size > 0) {
                    directives.blockRanges.push({ startLine: openStartLine, endLine: openEndLine, rules: new Set(rulesForTag) });
                }
            }
        }
    }
    const violations = [];
    const seen = new Set();
    const pushAt = (ruleId, offset, matchText, message = RULE_MESSAGES[ruleId]) => {
        const { line, column } = indexToLineCol(offset, source.lineOffsets);
        if (isSuppressed(directives, line, ruleId))
            return;
        const key = `${ruleId}:${line}:${column}`;
        if (seen.has(key))
            return;
        seen.add(key);
        violations.push({
            ruleId,
            severity: severityOf(ruleId),
            filePath,
            line,
            column,
            match: matchText,
            message,
            lineText: source.lines[line - 1] ?? '',
        });
    };
    const pushRegex = (ruleId, regex, customMessage, skipMatch) => {
        const re = new RegExp(regex.source, regex.flags);
        let match;
        while ((match = re.exec(source.masked)) !== null) {
            if (skipMatch && skipMatch(match.index, match[0]))
                continue;
            pushAt(ruleId, match.index, match[0], customMessage ? customMessage(match[0]) : undefined);
        }
    };
    const maskGradientRanges = isRuleEnabled('no-pure-black') || isRuleEnabled('no-gradient-glow')
        ? collectMaskGradientRanges(source.masked)
        : [];
    // 1. no-emoji (scans full normalized source including comments)
    if (isRuleEnabled('no-emoji')) {
        for (const hit of findDisallowedEmoji(source.normalized)) {
            if (isSuppressed(directives, hit.line, 'no-emoji'))
                continue;
            const key = `no-emoji:${hit.line}:${hit.column}`;
            if (seen.has(key))
                continue;
            seen.add(key);
            violations.push({
                ruleId: 'no-emoji',
                severity: severityOf('no-emoji'),
                filePath,
                line: hit.line,
                column: hit.column,
                match: hit.codePoint,
                message: `Disallowed emoji or UI glyph (${hit.codePoint}); use inline SVG icons instead.`,
                lineText: hit.lineText,
            });
        }
    }
    // 2. no-pure-black
    if (isRuleEnabled('no-pure-black')) {
        const inMaskGradient = (offset) => isOffsetInRanges(offset, maskGradientRanges);
        pushRegex('no-pure-black', PURE_BLACK_HEX_RE, undefined, inMaskGradient);
        pushRegex('no-pure-black', PURE_BLACK_RGB_RE, undefined, inMaskGradient);
        pushRegex('no-pure-black', PURE_BLACK_TW_RE);
    }
    // 3. no-single-side-accent-border
    if (isRuleEnabled('no-single-side-accent-border')) {
        pushRegex('no-single-side-accent-border', ACCENT_BORDER_TW_RE);
        pushRegex('no-single-side-accent-border', ACCENT_BORDER_CSS_RE);
    }
    // 4. no-rounded-full-refresh
    if (isRuleEnabled('no-rounded-full-refresh')) {
        const pushRoundedMatches = (text, baseOffset) => {
            for (const pattern of [ROUNDED_FULL_TW_RE, ROUNDED_FULL_CSS_RE, ROUNDED_FULL_JSX_RE]) {
                const re = new RegExp(pattern.source, pattern.flags);
                let m;
                while ((m = re.exec(text)) !== null) {
                    pushAt('no-rounded-full-refresh', baseOffset + m.index, m[0]);
                }
            }
        };
        const hasRoundedMatch = (text) => {
            for (const pattern of [ROUNDED_FULL_TW_RE, ROUNDED_FULL_CSS_RE, ROUNDED_FULL_JSX_RE]) {
                if (new RegExp(pattern.source, pattern.flags).test(text))
                    return true;
            }
            return false;
        };
        for (const seg of source.segments) {
            if (seg.kind === 'css') {
                for (const block of scanCssDeclarationBlocks(source.masked, seg.start, seg.end)) {
                    if (!REFRESH_TOKEN_RE.test(block.selector) || SPINNER_GUARD_RE.test(block.selector))
                        continue;
                    const cssRe = new RegExp(ROUNDED_FULL_CSS_RE.source, 'gi');
                    let m;
                    while ((m = cssRe.exec(block.body)) !== null) {
                        pushAt('no-rounded-full-refresh', block.bodyStart + m.index, m[0]);
                    }
                    const applyRe = new RegExp(ROUNDED_FULL_APPLY_RE.source, 'gi');
                    while ((m = applyRe.exec(block.body)) !== null) {
                        pushAt('no-rounded-full-refresh', block.bodyStart + m.index, m[0]);
                    }
                }
            }
            else {
                const tags = segmentTags.get(seg);
                if (tags) {
                    for (const scope of buildElementScopes(tags, seg.end)) {
                        if (!isButtonLikeTag(scope.openTag))
                            continue;
                        if (SPINNER_GUARD_RE.test(scope.openTag.raw))
                            continue;
                        if (!hasRoundedMatch(scope.openTag.raw))
                            continue;
                        const elementSource = source.masked.slice(scope.openTag.start, scope.elementEnd);
                        if (!REFRESH_TOKEN_RE.test(elementSource))
                            continue;
                        pushRoundedMatches(scope.openTag.raw, scope.openTag.start);
                    }
                }
                else if (seg.kind === 'script') {
                    for (const call of scanJsButtonCalls(source.masked, seg.start, seg.end)) {
                        if (SPINNER_GUARD_RE.test(call.raw) || !REFRESH_TOKEN_RE.test(call.raw))
                            continue;
                        pushRoundedMatches(call.raw, call.start);
                    }
                }
            }
        }
    }
    // 5. no-status-dot-pill
    if (isRuleEnabled('no-status-dot-pill')) {
        const flaggedDotLines = new Set();
        const recordDot = (offset, matchText) => {
            const { line } = indexToLineCol(offset, source.lineOffsets);
            flaggedDotLines.add(line);
            pushAt('no-status-dot-pill', offset, matchText);
        };
        for (const seg of source.segments) {
            if (seg.kind === 'css') {
                for (const block of scanCssDeclarationBlocks(source.masked, seg.start, seg.end)) {
                    if (SPINNER_GUARD_RE.test(block.selector) || SPINNER_GUARD_RE.test(block.body))
                        continue;
                    if (!DOT_CONTAINER_RE.test(block.selector) && !DOT_SELF_RE.test(block.selector))
                        continue;
                    const dotOffset = findDotMatchOffset(block.body);
                    if (dotOffset !== null) {
                        recordDot(block.bodyStart + dotOffset, 'status-dot');
                    }
                }
            }
            else {
                const tags = segmentTags.get(seg);
                if (!tags)
                    continue;
                const stack = [];
                for (const tag of tags) {
                    if (tag.isClosing) {
                        for (let i = stack.length - 1; i >= 0; i -= 1) {
                            if (stack[i].name.toLowerCase() === tag.name.toLowerCase()) {
                                stack.splice(i);
                                break;
                            }
                        }
                        continue;
                    }
                    const insideContainer = stack.some((frame) => frame.isContainer);
                    const selfContainer = DOT_CONTAINER_RE.test(tag.raw);
                    const selfDotHint = DOT_SELF_RE.test(tag.raw);
                    if ((insideContainer || selfDotHint) && !SPINNER_GUARD_RE.test(tag.raw)) {
                        const dotOffset = findDotMatchOffset(tag.raw);
                        if (dotOffset !== null) {
                            recordDot(tag.start + dotOffset, tag.raw.slice(dotOffset, dotOffset + 12).trim());
                        }
                    }
                    if (!tag.selfClosing) {
                        stack.push({ name: tag.name, isContainer: selfContainer });
                    }
                }
            }
        }
        // Fallback for single-line JS/TS h(...) badge/pill dot declarations
        const maskedLines = source.masked.split('\n');
        for (let idx = 0; idx < maskedLines.length; idx += 1) {
            const lineNum = idx + 1;
            if (flaggedDotLines.has(lineNum))
                continue;
            const lineText = maskedLines[idx] ?? '';
            if (!DOT_JS_CONTAINER_RE.test(lineText) || SPINNER_GUARD_RE.test(lineText))
                continue;
            const dotOffset = findDotMatchOffset(lineText);
            if (dotOffset !== null) {
                recordDot((source.lineOffsets[idx] ?? 0) + dotOffset, 'status-dot');
            }
        }
    }
    // 6. no-gradient-glow
    if (isRuleEnabled('no-gradient-glow')) {
        pushRegex('no-gradient-glow', GRADIENT_RE, undefined, (offset, matchText) => !matchText.toLowerCase().startsWith('bg-') && isOffsetInRanges(offset, maskGradientRanges));
    }
    // 7. no-brand-hex-leak (enabled only when multiBrand: true)
    if (isRuleEnabled('no-brand-hex-leak')) {
        pushRegex('no-brand-hex-leak', BRAND_HEX_RE, (m) => `Hardcoded Linky primary hex ${m}; use CSS custom properties.`);
        pushRegex('no-brand-hex-leak', NON_NEUTRAL_IMPORT_RE, (m) => {
            const neutral = m.replace(/\.css$/, '-neutral.css');
            return `Non-neutral import ${m} in multi-brand mode; use ${neutral}.`;
        });
        /* linky-ui-lint-ignore-start no-brand-hex-leak */
        pushRegex('no-brand-hex-leak', NON_NEUTRAL_JS_IMPORT_RE, (m) => {
            if (m === '@linky/ui/core/palette') {
                return 'Non-neutral import @linky/ui/core/palette in multi-brand mode; use @linky/ui/core/palette-neutral.';
            }
            return 'Non-neutral import @linky/ui/tokens in multi-brand mode; use neutral CSS custom properties.';
        });
        /* linky-ui-lint-ignore-end no-brand-hex-leak */
        const scanCssNamedImports = (pattern, separator) => {
            const re = new RegExp(pattern.source, pattern.flags);
            let match;
            while ((match = re.exec(source.masked)) !== null) {
                const list = match[1] ?? '';
                const bodyStart = match.index + match[0].indexOf('{') + 1;
                let partStart = 0;
                while (partStart <= list.length) {
                    const commaIdx = list.indexOf(',', partStart);
                    const partEnd = commaIdx === -1 ? list.length : commaIdx;
                    const rawPart = list.slice(partStart, partEnd);
                    const cleaned = rawPart.replace(/^\s*(?:type\s+)?/, '');
                    const leadLen = rawPart.length - cleaned.length;
                    const nameMatch = separator === 'as'
                        ? /^([A-Za-z0-9_$]+)(?:\s+as\s+[A-Za-z0-9_$]+)?\s*$/.exec(cleaned)
                        : /^([A-Za-z0-9_$]+)(?:\s*:\s*[A-Za-z0-9_$]+)?\s*$/.exec(cleaned);
                    if (nameMatch) {
                        const importedName = nameMatch[1];
                        const neutralAlt = NON_NEUTRAL_CSS_EXPORTS[importedName];
                        if (neutralAlt) {
                            pushAt('no-brand-hex-leak', bodyStart + partStart + leadLen, importedName, `Non-neutral export ${importedName} from @linky/ui/css in multi-brand mode; use ${neutralAlt}.`);
                        }
                    }
                    if (commaIdx === -1)
                        break;
                    partStart = commaIdx + 1;
                }
            }
        };
        scanCssNamedImports(CSS_MODULE_NAMED_IMPORT_RE, 'as');
        scanCssNamedImports(CSS_MODULE_DESTRUCTURE_RE, ':');
    }
    violations.sort((a, b) => a.line - b.line || a.column - b.column || a.ruleId.localeCompare(b.ruleId));
    return violations;
}
/** Lints multiple files in order and returns the combined violation list. */
export function lintUiFiles(files, options = {}) {
    const all = [];
    for (const file of files) {
        all.push(...lintUiSource(file.content, file.filePath, options));
    }
    return all;
}
/** Formats lint violations into a concise, deterministic human-readable report. */
export function formatUiLintReport(violations) {
    if (violations.length === 0)
        return '0 UI redline violations.';
    let errors = 0;
    let warnings = 0;
    const files = new Set();
    const lines = [];
    for (const v of violations) {
        files.add(v.filePath);
        if (v.severity === 'error')
            errors += 1;
        else
            warnings += 1;
        lines.push(`${v.filePath}:${v.line}:${v.column} [${v.severity}] ${v.ruleId}: ${v.message}`);
    }
    lines.push(`Found ${violations.length} UI redline violation(s) (${errors} error(s), ${warnings} warning(s)) in ${files.size} file(s).`);
    return lines.join('\n');
}
