export type AppSwitcherSvgTag = 'path' | 'rect' | 'circle' | 'line' | 'polyline' | 'polygon' | 'g'

export interface AppSwitcherSvgNode {
  readonly tag: AppSwitcherSvgTag
  readonly attrs: Readonly<Record<string, string | number>>
  readonly children?: readonly AppSwitcherSvgNode[]
}

export interface AppSwitcherIconSpec {
  readonly viewBox: string
  readonly fill?: string
  readonly stroke?: string
  readonly strokeWidth?: number | string
  readonly strokeLinecap?: string
  readonly strokeLinejoin?: string
  readonly framed?: boolean
  readonly elements: readonly AppSwitcherSvgNode[]
}

export interface AppSwitcherGroup {
  readonly id: string
  readonly title: string
  readonly badge?: string
}

export interface AppSwitcherItem {
  readonly id: string
  readonly name: string
  readonly shortName?: string
  readonly description?: string
  readonly url: string
  readonly host?: string
  readonly groupId: string
  readonly keywords?: string
  readonly icon?: AppSwitcherIconSpec
  readonly openInNewTab?: boolean
}

export interface AppSwitcherCatalog {
  readonly groups: readonly AppSwitcherGroup[]
  readonly items: readonly AppSwitcherItem[]
  readonly portalUrl?: string
  readonly portalLabel?: string
}

export interface AppSwitcherFilteredGroup {
  readonly group: AppSwitcherGroup
  readonly items: readonly AppSwitcherItem[]
}

export interface AppSwitcherFilterResult {
  readonly groups: readonly AppSwitcherFilteredGroup[]
  readonly flatItems: readonly AppSwitcherItem[]
  readonly totalCount: number
}

export type AppSwitcherMoveDirection = 'next' | 'prev' | 'first' | 'last'

export interface AppSwitcherLoaderOptions {
  readonly ttlMs?: number
  readonly storageKey?: string
  readonly fetchImpl?: typeof fetch
}

export interface AppSwitcherLoader {
  load: (opts?: { force?: boolean }) => Promise<AppSwitcherCatalog>
  clear: () => void
}

const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000
const FALLBACK_GROUP_ID = '__other__'
const FALLBACK_GROUP_TITLE = '其他'
const MAX_SVG_DEPTH = 3
const MAX_SVG_NODES = 32
const MAX_PATH_ATTR_LEN = 4096

const VIEWBOX_RE = /^-?\d+(?:\.\d+)?(?:\s+-?\d+(?:\.\d+)?){3}$/
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/
const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/
const RGB_COLOR_RE = /^rgba?\(\s*\d{1,3}(?:\.\d+)?\s*,\s*\d{1,3}(?:\.\d+)?\s*,\s*\d{1,3}(?:\.\d+)?(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/
const VAR_TOKEN_RE = /^var\(--lk-[a-z0-9-]+\)$/
const TRANSFORM_STEP_RE = /(?:translate|rotate|scale|matrix)\(\s*[-+]?(?:\d+\.?\d*|\.\d+)(?:(?:\s*,\s*|\s+)[-+]?(?:\d+\.?\d*|\.\d+))*\s*\)\s*/y
const NUMBER_STR_RE = /^[-+]?(?:\d+\.?\d*|\.\d+)$/
const SAFE_GEOMETRY_RE = /^[a-zA-Z0-9\s.,+-]+$/
const LINE_CAP_SET = new Set(['butt', 'round', 'square'])
const LINE_JOIN_SET = new Set(['miter', 'round', 'bevel'])

const SVG_TAGS = new Set<AppSwitcherSvgTag>([
  'path',
  'rect',
  'circle',
  'line',
  'polyline',
  'polygon',
  'g',
])

const SVG_NUMERIC_ATTRS = new Set([
  'x',
  'y',
  'width',
  'height',
  'rx',
  'ry',
  'cx',
  'cy',
  'r',
  'x1',
  'y1',
  'x2',
  'y2',
  'stroke-width',
  'opacity',
  'fill-opacity',
  'stroke-opacity',
])

const SVG_ATTR_ALLOWLIST = new Set([
  'd',
  'points',
  'fill',
  'stroke',
  'stroke-linecap',
  'stroke-linejoin',
  'transform',
  ...SVG_NUMERIC_ATTRS,
])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asTrimmedString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

function isSafePaintValue(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > 64) return false
  const lower = trimmed.toLowerCase()
  if (lower.includes('url(') || lower.includes('expression(')) return false
  if (lower === 'none' || lower === 'currentcolor') return true
  return HEX_COLOR_RE.test(trimmed) || RGB_COLOR_RE.test(trimmed) || VAR_TOKEN_RE.test(trimmed)
}

function isSafeTransform(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  if (trimmed.length === 0 || trimmed.length > 256) return undefined
  let pos = 0
  while (pos < trimmed.length) {
    TRANSFORM_STEP_RE.lastIndex = pos
    const match = TRANSFORM_STEP_RE.exec(trimmed)
    if (!match || match[0].length === 0) return undefined
    pos = TRANSFORM_STEP_RE.lastIndex
  }
  return trimmed
}

function isSafeNumericAttr(value: unknown): string | number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return NUMBER_STR_RE.test(trimmed) ? trimmed : undefined
  }
  return undefined
}

function sanitizeSvgNode(
  raw: unknown,
  depth: number,
  counter: { count: number },
): AppSwitcherSvgNode | null {
  if (!isRecord(raw) || depth > MAX_SVG_DEPTH) return null
  if (counter.count >= MAX_SVG_NODES) return null
  const tag = raw.tag
  if (typeof tag !== 'string' || !SVG_TAGS.has(tag as AppSwitcherSvgTag)) return null
  const rawAttrs = isRecord(raw.attrs) ? raw.attrs : {}
  const attrs: Record<string, string | number> = {}

  for (const [key, val] of Object.entries(rawAttrs)) {
    if (!SVG_ATTR_ALLOWLIST.has(key)) return null
    if (key === 'fill' || key === 'stroke') {
      if (!isSafePaintValue(val)) return null
      attrs[key] = val.trim()
    } else if (key === 'stroke-linecap') {
      if (typeof val !== 'string' || !LINE_CAP_SET.has(val.trim())) return null
      attrs[key] = val.trim()
    } else if (key === 'stroke-linejoin') {
      if (typeof val !== 'string' || !LINE_JOIN_SET.has(val.trim())) return null
      attrs[key] = val.trim()
    } else if (key === 'transform') {
      const safeTransform = isSafeTransform(val)
      if (!safeTransform) return null
      attrs[key] = safeTransform
    } else if (key === 'd' || key === 'points') {
      if (typeof val !== 'string') return null
      const trimmed = val.trim()
      if (!trimmed || trimmed.length > MAX_PATH_ATTR_LEN || !SAFE_GEOMETRY_RE.test(trimmed)) return null
      attrs[key] = trimmed
    } else if (SVG_NUMERIC_ATTRS.has(key)) {
      const numVal = isSafeNumericAttr(val)
      if (numVal === undefined) return null
      attrs[key] = numVal
    }
  }

  counter.count += 1
  if (raw.children === undefined) {
    return { tag: tag as AppSwitcherSvgTag, attrs }
  }
  if (!Array.isArray(raw.children) || depth >= MAX_SVG_DEPTH) return null
  const children: AppSwitcherSvgNode[] = []
  for (const childRaw of raw.children) {
    const child = sanitizeSvgNode(childRaw, depth + 1, counter)
    if (!child) return null
    children.push(child)
  }
  return { tag: tag as AppSwitcherSvgTag, attrs, children }
}

/** Validates and normalizes an http/https URL; rejects javascript:, data:, relative, and control-char inputs. */
export function sanitizeAppSwitcherUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed || CONTROL_CHAR_RE.test(trimmed)) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    return parsed.toString()
  } catch {
    return null
  }
}

/** Validates a structured SVG icon specification against strict tag, attribute, paint, depth, and node limits. */
export function sanitizeAppSwitcherIcon(raw: unknown): AppSwitcherIconSpec | undefined {
  if (!isRecord(raw)) return undefined
  const viewBox = asTrimmedString(raw.viewBox)
  if (!viewBox || !VIEWBOX_RE.test(viewBox)) return undefined
  if (!Array.isArray(raw.elements) || raw.elements.length === 0) return undefined

  let fill: string | undefined
  if (raw.fill !== undefined) {
    if (!isSafePaintValue(raw.fill)) return undefined
    fill = raw.fill.trim()
  }
  let stroke: string | undefined
  if (raw.stroke !== undefined) {
    if (!isSafePaintValue(raw.stroke)) return undefined
    stroke = raw.stroke.trim()
  }
  let strokeWidth: number | string | undefined
  if (raw.strokeWidth !== undefined) {
    strokeWidth = isSafeNumericAttr(raw.strokeWidth)
    if (strokeWidth === undefined) return undefined
  }
  let strokeLinecap: string | undefined
  if (raw.strokeLinecap !== undefined) {
    if (typeof raw.strokeLinecap !== 'string' || !LINE_CAP_SET.has(raw.strokeLinecap.trim())) return undefined
    strokeLinecap = raw.strokeLinecap.trim()
  }
  let strokeLinejoin: string | undefined
  if (raw.strokeLinejoin !== undefined) {
    if (typeof raw.strokeLinejoin !== 'string' || !LINE_JOIN_SET.has(raw.strokeLinejoin.trim())) return undefined
    strokeLinejoin = raw.strokeLinejoin.trim()
  }
  let framed: boolean | undefined
  if (raw.framed !== undefined) {
    if (typeof raw.framed !== 'boolean') return undefined
    framed = raw.framed
  }

  const counter = { count: 0 }
  const elements: AppSwitcherSvgNode[] = []
  for (const elRaw of raw.elements) {
    const el = sanitizeSvgNode(elRaw, 1, counter)
    if (!el) return undefined
    elements.push(el)
  }
  if (elements.length === 0) return undefined

  return {
    viewBox,
    ...(fill !== undefined ? { fill } : {}),
    ...(stroke !== undefined ? { stroke } : {}),
    ...(strokeWidth !== undefined ? { strokeWidth } : {}),
    ...(strokeLinecap !== undefined ? { strokeLinecap } : {}),
    ...(strokeLinejoin !== undefined ? { strokeLinejoin } : {}),
    ...(framed !== undefined ? { framed } : {}),
    elements,
  }
}

function isExplicitPaint(value: unknown): boolean {
  if (typeof value !== 'string') return false
  const lower = value.trim().toLowerCase()
  return lower.length > 0 && lower !== 'none' && lower !== 'currentcolor'
}

function nodesHaveExplicitPaint(nodes: readonly AppSwitcherSvgNode[]): boolean {
  for (const node of nodes) {
    if (isExplicitPaint(node.attrs.fill) || isExplicitPaint(node.attrs.stroke)) return true
    if (node.children?.length && nodesHaveExplicitPaint(node.children)) return true
  }
  return false
}

/** Returns true when an icon spec should render frameless (bare) without a boxed background/border. */
export function isAppSwitcherIconBare(spec: AppSwitcherIconSpec | undefined): boolean {
  if (!spec) return false
  if (spec.framed !== undefined) return !spec.framed
  if (isExplicitPaint(spec.fill) || isExplicitPaint(spec.stroke) || nodesHaveExplicitPaint(spec.elements)) {
    return true
  }
  return spec.fill !== undefined && spec.fill.trim().toLowerCase() !== 'none' && spec.stroke === undefined
}

/** Normalizes an untrusted app-switcher catalog payload into safe groups, items, and optional portal link. */
export function normalizeAppSwitcherCatalog(raw: unknown): AppSwitcherCatalog {
  if (!isRecord(raw)) return { groups: [], items: [] }

  const groups: AppSwitcherGroup[] = []
  const seenGroupIds = new Set<string>()
  if (Array.isArray(raw.groups)) {
    for (const entry of raw.groups) {
      if (!isRecord(entry)) continue
      const id = asTrimmedString(entry.id)
      const title = asTrimmedString(entry.title)
      if (!id || !title || seenGroupIds.has(id)) continue
      seenGroupIds.add(id)
      const badge = asTrimmedString(entry.badge)
      groups.push({ id, title, ...(badge ? { badge } : {}) })
    }
  }

  const items: AppSwitcherItem[] = []
  const seenItemIds = new Set<string>()
  if (Array.isArray(raw.items)) {
    for (const entry of raw.items) {
      if (!isRecord(entry)) continue
      const id = asTrimmedString(entry.id)
      const name = asTrimmedString(entry.name)
      const url = sanitizeAppSwitcherUrl(entry.url)
      if (!id || !name || !url || seenItemIds.has(id)) continue
      seenItemIds.add(id)
      const shortName = asTrimmedString(entry.shortName)
      const description = asTrimmedString(entry.description)
      const host = asTrimmedString(entry.host)
      const groupId = asTrimmedString(entry.groupId) ?? FALLBACK_GROUP_ID
      const keywords = asTrimmedString(entry.keywords)
      const icon = sanitizeAppSwitcherIcon(entry.icon)
      const openInNewTab = entry.openInNewTab === true ? true : undefined
      items.push({
        id,
        name,
        ...(shortName ? { shortName } : {}),
        ...(description ? { description } : {}),
        url,
        ...(host ? { host } : {}),
        groupId,
        ...(keywords ? { keywords } : {}),
        ...(icon ? { icon } : {}),
        ...(openInNewTab ? { openInNewTab } : {}),
      })
    }
  }

  const portalUrl = sanitizeAppSwitcherUrl(raw.portalUrl) ?? undefined
  const portalLabel = portalUrl ? asTrimmedString(raw.portalLabel) : undefined

  return {
    groups,
    items,
    ...(portalUrl ? { portalUrl } : {}),
    ...(portalLabel ? { portalLabel } : {}),
  }
}

function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/'
  return pathname.replace(/\/+$/, '') || '/'
}

/** Resolves the active app ID from an explicit ID or longest matching origin + pathname prefix. */
export function resolveCurrentAppId(
  items: readonly AppSwitcherItem[],
  currentUrl?: string,
  explicitCurrentId?: string,
): string | null {
  const explicit = asTrimmedString(explicitCurrentId)
  if (explicit && items.some((item) => item.id === explicit)) {
    return explicit
  }

  const safeCurrent = sanitizeAppSwitcherUrl(currentUrl)
  if (!safeCurrent) return null

  const current = new URL(safeCurrent)
  const currentPath = normalizePathname(current.pathname)
  let bestId: string | null = null
  let bestLen = -1

  for (const item of items) {
    const safeItemUrl = sanitizeAppSwitcherUrl(item.url)
    if (!safeItemUrl) continue
    const candidate = new URL(safeItemUrl)
    if (candidate.origin !== current.origin) continue
    const candidatePath = normalizePathname(candidate.pathname)
    const matches = candidatePath === '/'
      || currentPath === candidatePath
      || currentPath.startsWith(`${candidatePath}/`)
    if (!matches) continue
    if (candidatePath.length > bestLen) {
      bestLen = candidatePath.length
      bestId = item.id
    }
  }

  return bestId
}

/** Filters a catalog using multi-token case-insensitive matching while preserving group order. */
export function filterAppSwitcherCatalog(
  catalog: AppSwitcherCatalog,
  query: string,
): AppSwitcherFilterResult {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const groupTitleById = new Map<string, string>()
  const buckets = new Map<string, AppSwitcherItem[]>()
  for (const group of catalog.groups) {
    groupTitleById.set(group.id, group.title)
    buckets.set(group.id, [])
  }
  const fallbackItems: AppSwitcherItem[] = []

  for (const item of catalog.items) {
    if (tokens.length > 0) {
      const groupTitle = groupTitleById.get(item.groupId) ?? FALLBACK_GROUP_TITLE
      const haystack = [
        item.name,
        item.shortName ?? '',
        item.description ?? '',
        item.host ?? '',
        item.keywords ?? '',
        item.id,
        groupTitle,
      ].join(' ').toLowerCase()
      if (!tokens.every((token) => haystack.includes(token))) continue
    }
    const target = buckets.get(item.groupId)
    if (target) target.push(item)
    else fallbackItems.push(item)
  }

  const groups: AppSwitcherFilteredGroup[] = []
  const flatItems: AppSwitcherItem[] = []
  for (const group of catalog.groups) {
    const items = buckets.get(group.id) ?? []
    if (items.length === 0) continue
    groups.push({ group, items })
    flatItems.push(...items)
  }
  if (fallbackItems.length > 0) {
    groups.push({
      group: { id: FALLBACK_GROUP_ID, title: FALLBACK_GROUP_TITLE },
      items: fallbackItems,
    })
    flatItems.push(...fallbackItems)
  }

  return { groups, flatItems, totalCount: flatItems.length }
}

/** Moves active item highlight index across a flat list with clean wrap-around. */
export function moveAppSwitcherIndex(
  total: number,
  current: number,
  direction: AppSwitcherMoveDirection,
): number {
  if (total <= 0) return -1
  if (direction === 'first') return 0
  if (direction === 'last') return total - 1
  if (direction === 'next') {
    return current < 0 || current >= total - 1 ? 0 : current + 1
  }
  return current <= 0 || current >= total ? total - 1 : current - 1
}

function readStorageCache(key: string): { expiresAt: number; catalog: AppSwitcherCatalog } | null {
  try {
    if (typeof sessionStorage === 'undefined') return null
    const raw = sessionStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as unknown
    if (!isRecord(parsed) || typeof parsed.expiresAt !== 'number' || parsed.expiresAt <= Date.now()) {
      sessionStorage.removeItem(key)
      return null
    }
    return { expiresAt: parsed.expiresAt, catalog: normalizeAppSwitcherCatalog(parsed.catalog) }
  } catch {
    return null
  }
}

function writeStorageCache(key: string, catalog: AppSwitcherCatalog, ttlMs: number): void {
  try {
    if (typeof sessionStorage === 'undefined') return
    sessionStorage.setItem(key, JSON.stringify({ expiresAt: Date.now() + ttlMs, catalog }))
  } catch {
    /* ignore quota or restricted storage errors */
  }
}

function removeStorageCache(key: string): void {
  try {
    if (typeof sessionStorage === 'undefined') return
    sessionStorage.removeItem(key)
  } catch {
    /* ignore restricted storage errors */
  }
}

/** Creates a deduplicating, TTL-cached loader for an app-switcher catalog JSON endpoint. */
export function createAppSwitcherLoader(
  endpoint: string,
  options: AppSwitcherLoaderOptions = {},
): AppSwitcherLoader {
  const ttlMs = options.ttlMs ?? DEFAULT_CACHE_TTL_MS
  const storageKey = options.storageKey
  let memCache: { expiresAt: number; catalog: AppSwitcherCatalog } | null = null
  let inFlight: { generation: number; promise: Promise<AppSwitcherCatalog> } | null = null
  let generation = 0

  const load = async (opts?: { force?: boolean }): Promise<AppSwitcherCatalog> => {
    const force = opts?.force === true
    if (!force) {
      if (memCache && memCache.expiresAt > Date.now()) return memCache.catalog
      if (storageKey) {
        const stored = readStorageCache(storageKey)
        if (stored) {
          memCache = stored
          return stored.catalog
        }
      }
      if (inFlight && inFlight.generation === generation) return inFlight.promise
    }

    const reqGen = ++generation
    const fetcher = options.fetchImpl ?? (typeof fetch === 'function' ? fetch : undefined)
    if (!fetcher) {
      throw new Error('Fetch implementation is unavailable')
    }

    const promise = (async () => {
      const res = await fetcher(endpoint, {
        method: 'GET',
        credentials: 'same-origin',
        headers: { accept: 'application/json' },
      })
      if (!res.ok) {
        throw new Error(`App switcher catalog request failed (${res.status})`)
      }
      const contentType = (res.headers.get('content-type') ?? '').toLowerCase()
      if (!contentType.includes('application/json')) {
        throw new Error('App switcher catalog response must be JSON')
      }
      const data = await res.json()
      const catalog = normalizeAppSwitcherCatalog(data)
      if (reqGen === generation) {
        memCache = { expiresAt: Date.now() + ttlMs, catalog }
        if (storageKey && ttlMs > 0) writeStorageCache(storageKey, catalog, ttlMs)
      }
      return catalog
    })()

    inFlight = { generation: reqGen, promise }
    try {
      return await promise
    } finally {
      if (inFlight?.generation === reqGen) inFlight = null
    }
  }

  const clear = () => {
    generation += 1
    memCache = null
    inFlight = null
    if (storageKey) removeStorageCache(storageKey)
  }

  return { load, clear }
}
