import { beforeEach, describe, expect, it } from 'bun:test'
import {
  createAppSwitcherLoader,
  filterAppSwitcherCatalog,
  isAppSwitcherIconBare,
  moveAppSwitcherIndex,
  normalizeAppSwitcherCatalog,
  resolveCurrentAppId,
  sanitizeAppSwitcherIcon,
  sanitizeAppSwitcherUrl,
  type AppSwitcherCatalog,
} from '../src/core/appSwitcher.js'

const sampleCatalog: AppSwitcherCatalog = {
  groups: [
    { id: 'workspace', title: 'Workspace' },
    { id: 'ops', title: 'Operations' },
    { id: 'empty', title: 'Empty Group' },
  ],
  items: [
    {
      id: 'mail',
      name: 'Enterprise Mail',
      shortName: 'Mail',
      description: 'Shared team inbox',
      url: 'https://mail.example.com/',
      host: 'mail.example.com',
      groupId: 'workspace',
      keywords: 'email inbox 邮箱',
    },
    {
      id: 'crm',
      name: 'Customer CRM',
      url: 'https://crm.example.com',
      host: 'crm.example.com',
      groupId: 'workspace',
      keywords: '客户 商机',
    },
    {
      id: 'crm-contracts',
      name: 'Contracts Hub',
      url: 'https://crm.example.com/contracts',
      host: 'crm.example.com',
      groupId: 'workspace',
      keywords: '合同',
    },
    {
      id: 'monitor',
      name: 'Ops Monitor',
      url: 'https://ops.example.com',
      host: 'ops.example.com',
      groupId: 'ops',
    },
    {
      id: 'misc',
      name: 'Standalone Tool',
      url: 'https://tool.example.com',
      host: 'tool.example.com',
      groupId: 'unlisted-group',
    },
  ],
  portalUrl: 'https://portal.example.com',
  portalLabel: 'All Apps',
}

describe('sanitizeAppSwitcherUrl', () => {
  it('allows http and https URLs and rejects unsafe schemes or malformed strings', () => {
    expect(sanitizeAppSwitcherUrl('https://portal.example.com')).toBe('https://portal.example.com/')
    expect(sanitizeAppSwitcherUrl('  http://localhost:3000/app  ')).toBe('http://localhost:3000/app')
    expect(sanitizeAppSwitcherUrl('javascript:alert(1)')).toBeNull()
    expect(sanitizeAppSwitcherUrl('JAVASCRIPT:alert(1)')).toBeNull()
    expect(sanitizeAppSwitcherUrl('data:text/html,<script>alert(1)</script>')).toBeNull()
    expect(sanitizeAppSwitcherUrl('vbscript:msgbox(1)')).toBeNull()
    expect(sanitizeAppSwitcherUrl('/relative/path')).toBeNull()
    expect(sanitizeAppSwitcherUrl('https://example.com/\nfoo')).toBeNull()
    expect(sanitizeAppSwitcherUrl('')).toBeNull()
    expect(sanitizeAppSwitcherUrl(null)).toBeNull()
  })
})

describe('sanitizeAppSwitcherIcon', () => {
  it('accepts valid structured SVG icon specs including nested groups', () => {
    const icon = sanitizeAppSwitcherIcon({
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.8,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      elements: [
        { tag: 'rect', attrs: { x: 2, y: 2, width: 12, height: 12, rx: 3, stroke: 'var(--lk-primary-600)' } },
        {
          tag: 'g',
          attrs: { transform: 'rotate(15 12 12)' },
          children: [
            { tag: 'path', attrs: { d: 'M8 12h8', fill: 'rgba(15, 23, 42, 0.2)' } },
            { tag: 'circle', attrs: { cx: 12, cy: 12, r: 2, fill: '#334155' } },
          ],
        },
      ],
    })
    expect(icon).toBeDefined()
    expect(icon?.elements).toHaveLength(2)

    expect(sanitizeAppSwitcherIcon({ viewBox: '0 0 24 24', framed: false, elements: [{ tag: 'rect', attrs: { x: 2, y: 2, width: 20, height: 20 } }] })?.framed).toBe(false)
    expect(sanitizeAppSwitcherIcon({ viewBox: '0 0 24 24', framed: true, elements: [{ tag: 'rect', attrs: { x: 2, y: 2, width: 20, height: 20 } }] })?.framed).toBe(true)
    expect(sanitizeAppSwitcherIcon({ viewBox: '0 0 24 24', framed: 'false' as never, elements: [{ tag: 'rect', attrs: { x: 2, y: 2, width: 20, height: 20 } }] })).toBeUndefined()
  })

  it('classifies standalone brand/filled icons as bare and keeps stroke or framed icons boxed', () => {
    expect(isAppSwitcherIconBare(undefined)).toBe(false)
    expect(isAppSwitcherIconBare({
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      elements: [{ tag: 'rect', attrs: { x: 2, y: 2, width: 20, height: 20 } }],
    })).toBe(false)
    expect(isAppSwitcherIconBare({
      viewBox: '0 0 24 24',
      elements: [
        { tag: 'rect', attrs: { x: 2, y: 2, width: 12, height: 12, fill: '#2563eb' } },
        { tag: 'circle', attrs: { cx: 14, cy: 14, r: 3, fill: '#ffffff' } },
      ],
    })).toBe(true)
    expect(isAppSwitcherIconBare({
      viewBox: '0 0 24 24',
      elements: [{ tag: 'g', attrs: {}, children: [{ tag: 'path', attrs: { d: 'M2 2h20', stroke: '#64748b' } }] }],
    })).toBe(true)
    expect(isAppSwitcherIconBare({
      viewBox: '0 0 24 24',
      fill: 'currentColor',
      elements: [{ tag: 'path', attrs: { d: 'M2 2h20v20H2Z' } }],
    })).toBe(true)
    expect(isAppSwitcherIconBare({
      viewBox: '0 0 24 24',
      framed: true,
      elements: [{ tag: 'rect', attrs: { x: 2, y: 2, width: 20, height: 20, fill: '#2563eb' } }],
    })).toBe(false)
    expect(isAppSwitcherIconBare({
      viewBox: '0 0 24 24',
      framed: false,
      fill: 'none',
      stroke: 'currentColor',
      elements: [{ tag: 'path', attrs: { d: 'M2 2h20' } }],
    })).toBe(true)
  })

  it('rejects disallowed tags, attributes, paints, transforms, viewBox, depth, and node counts', () => {
    const validEl = { tag: 'path', attrs: { d: 'M1 1h10' } }
    expect(sanitizeAppSwitcherIcon({ viewBox: '0 0 24', elements: [validEl] })).toBeUndefined()
    expect(sanitizeAppSwitcherIcon({ viewBox: '0 0 24 24', elements: [] })).toBeUndefined()
    expect(sanitizeAppSwitcherIcon({ viewBox: '0 0 24 24', elements: [{ tag: 'script', attrs: {} }] })).toBeUndefined()
    expect(sanitizeAppSwitcherIcon({ viewBox: '0 0 24 24', elements: [{ tag: 'foreignObject', attrs: {} }] })).toBeUndefined()
    expect(sanitizeAppSwitcherIcon({ viewBox: '0 0 24 24', elements: [{ tag: 'path', attrs: { d: 'M0 0', onload: 'x()' } }] })).toBeUndefined()
    expect(sanitizeAppSwitcherIcon({ viewBox: '0 0 24 24', elements: [{ tag: 'path', attrs: { d: 'M0 0', href: 'https://evil.example' } }] })).toBeUndefined()
    expect(sanitizeAppSwitcherIcon({ viewBox: '0 0 24 24', elements: [{ tag: 'path', attrs: { d: 'M0 0', style: 'fill:red' } }] })).toBeUndefined()
    expect(sanitizeAppSwitcherIcon({ viewBox: '0 0 24 24', elements: [{ tag: 'path', attrs: { d: 'M0 0', fill: 'url(#evil)' } }] })).toBeUndefined()
    expect(sanitizeAppSwitcherIcon({ viewBox: '0 0 24 24', elements: [{ tag: 'path', attrs: { d: 'M0 0', stroke: 'expression(1)' } }] })).toBeUndefined()
    expect(sanitizeAppSwitcherIcon({ viewBox: '0 0 24 24', fill: 'url(https://evil.example/x.svg)', elements: [validEl] })).toBeUndefined()
    expect(sanitizeAppSwitcherIcon({ viewBox: '0 0 24 24', elements: [{ tag: 'g', attrs: { transform: 'scale(1) foo()' } }] })).toBeUndefined()
    expect(sanitizeAppSwitcherIcon({
      viewBox: '0 0 24 24',
      elements: [{
        tag: 'g',
        attrs: {},
        children: [{
          tag: 'g',
          attrs: {},
          children: [{
            tag: 'g',
            attrs: {},
            children: [validEl],
          }],
        }],
      }],
    })).toBeUndefined()
    expect(sanitizeAppSwitcherIcon({
      viewBox: '0 0 24 24',
      elements: Array.from({ length: 33 }, () => validEl),
    })).toBeUndefined()
  })

  it('validates chained transforms in linear time without ReDoS backtracking', () => {
    const valid = sanitizeAppSwitcherIcon({
      viewBox: '0 0 24 24',
      elements: [
        { tag: 'g', attrs: { transform: 'translate(2, 4) rotate(15 12 12)' }, children: [{ tag: 'path', attrs: { d: 'M1 1h5' } }] },
        { tag: 'g', attrs: { transform: 'translate(1,2)scale(0.5)' }, children: [{ tag: 'path', attrs: { d: 'M1 1h5' } }] },
      ],
    })
    expect(valid).toBeDefined()

    for (const repeats of [24, 80]) {
      const start = performance.now()
      const res = sanitizeAppSwitcherIcon({
        viewBox: '0 0 24 24',
        elements: [{ tag: 'g', attrs: { transform: `${'scale(1) '.repeat(repeats)}!` } }],
      })
      expect(res).toBeUndefined()
      expect(performance.now() - start).toBeLessThan(50)
    }
  })
})

describe('normalizeAppSwitcherCatalog', () => {
  it('drops invalid items/groups/icons/portalUrl and deduplicates IDs', () => {
    const normalized = normalizeAppSwitcherCatalog({
      groups: [
        { id: 'g1', title: 'Group 1' },
        { id: 'g1', title: 'Duplicate' },
        { id: '', title: 'Missing ID' },
      ],
      items: [
        { id: 'a', name: 'App A', url: 'https://a.example.com', groupId: 'g1', openInNewTab: true },
        { id: 'a', name: 'Dup A', url: 'https://dup.example.com', groupId: 'g1' },
        { id: 'b', name: 'Bad URL', url: 'javascript:void(0)', groupId: 'g1' },
        { id: 'c', name: 'Bad Icon', url: 'https://c.example.com', groupId: 'g1', icon: { viewBox: '0 0 1 1', elements: [{ tag: 'script', attrs: {} }] } },
      ],
      portalUrl: 'javascript:alert(1)',
      portalLabel: 'Ignored',
    })
    expect(normalized.groups).toEqual([{ id: 'g1', title: 'Group 1' }])
    expect(normalized.items.map((item) => item.id)).toEqual(['a', 'c'])
    expect(normalized.items[0]?.openInNewTab).toBe(true)
    expect(normalized.items[1]?.icon).toBeUndefined()
    expect(normalized.portalUrl).toBeUndefined()
    expect(normalized.portalLabel).toBeUndefined()
  })
})

describe('resolveCurrentAppId', () => {
  it('prefers valid explicit ID and falls back to longest origin + pathname prefix match', () => {
    expect(resolveCurrentAppId(sampleCatalog.items, 'https://ops.example.com', 'mail')).toBe('mail')
    expect(resolveCurrentAppId(sampleCatalog.items, 'https://ops.example.com', 'missing')).toBe('monitor')
    expect(resolveCurrentAppId(sampleCatalog.items, 'https://crm.example.com/contracts')).toBe('crm-contracts')
    expect(resolveCurrentAppId(sampleCatalog.items, 'https://crm.example.com/contracts/123')).toBe('crm-contracts')
    expect(resolveCurrentAppId(sampleCatalog.items, 'https://crm.example.com/contracts-archive')).toBe('crm')
    expect(resolveCurrentAppId(sampleCatalog.items, 'https://other.example.com/')).toBeNull()
    expect(resolveCurrentAppId(sampleCatalog.items, 'javascript:void(0)')).toBeNull()
  })
})

describe('filterAppSwitcherCatalog', () => {
  it('preserves group order, omits empty groups, supports multi-token matching, and adds fallback group', () => {
    const all = filterAppSwitcherCatalog(sampleCatalog, '')
    expect(all.groups.map((g) => g.group.id)).toEqual(['workspace', 'ops', '__other__'])
    expect(all.flatItems.map((i) => i.id)).toEqual(['mail', 'crm', 'crm-contracts', 'monitor', 'misc'])
    expect(all.totalCount).toBe(5)

    const zh = filterAppSwitcherCatalog(sampleCatalog, 'workspace 邮箱')
    expect(zh.groups.map((g) => g.group.id)).toEqual(['workspace'])
    expect(zh.flatItems.map((i) => i.id)).toEqual(['mail'])

    const none = filterAppSwitcherCatalog(sampleCatalog, 'no-such-keyword')
    expect(none.groups).toEqual([])
    expect(none.totalCount).toBe(0)
  })
})

describe('moveAppSwitcherIndex', () => {
  it('wraps cleanly and returns -1 for empty lists', () => {
    expect(moveAppSwitcherIndex(0, -1, 'next')).toBe(-1)
    expect(moveAppSwitcherIndex(3, -1, 'next')).toBe(0)
    expect(moveAppSwitcherIndex(3, 2, 'next')).toBe(0)
    expect(moveAppSwitcherIndex(3, -1, 'prev')).toBe(2)
    expect(moveAppSwitcherIndex(3, 0, 'prev')).toBe(2)
    expect(moveAppSwitcherIndex(3, 1, 'first')).toBe(0)
    expect(moveAppSwitcherIndex(3, 1, 'last')).toBe(2)
  })
})

describe('createAppSwitcherLoader', () => {
  const storage = new Map<string, string>()

  beforeEach(() => {
    storage.clear()
    Object.defineProperty(globalThis, 'sessionStorage', {
      configurable: true,
      writable: true,
      value: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, val: string) => { storage.set(key, val) },
        removeItem: (key: string) => { storage.delete(key) },
      },
    })
  })

  it('deduplicates concurrent loads, caches in memory and sessionStorage, and forces refresh', async () => {
    let calls = 0
    const fetchImpl = (async () => {
      calls += 1
      await Promise.resolve()
      return new Response(JSON.stringify({
        groups: [{ id: 'g', title: 'Group' }],
        items: [{ id: `app-${calls}`, name: `App ${calls}`, url: 'https://app.example.com', groupId: 'g' }],
      }), { status: 200, headers: { 'content-type': 'application/json; charset=utf-8' } })
    }) as unknown as typeof fetch

    const loader = createAppSwitcherLoader('/api/apps', { ttlMs: 60_000, storageKey: 'lk-test-apps', fetchImpl })
    const [a, b] = await Promise.all([loader.load(), loader.load()])
    expect(calls).toBe(1)
    expect(a.items[0]?.id).toBe('app-1')
    expect(b.items[0]?.id).toBe('app-1')

    const cached = await loader.load()
    expect(calls).toBe(1)
    expect(cached.items[0]?.id).toBe('app-1')

    const loader2 = createAppSwitcherLoader('/api/apps', { ttlMs: 60_000, storageKey: 'lk-test-apps', fetchImpl })
    const fromStorage = await loader2.load()
    expect(calls).toBe(1)
    expect(fromStorage.items[0]?.id).toBe('app-1')

    const forced = await loader2.load({ force: true })
    expect(calls).toBe(2)
    expect(forced.items[0]?.id).toBe('app-2')

    loader2.clear()
    expect(storage.has('lk-test-apps')).toBe(false)
  })

  it('preserves original sessionStorage expiresAt instead of extending TTL on read', async () => {
    const now = Date.now()
    const origExpiry = now + 50
    storage.set('lk-test-ttl', JSON.stringify({
      expiresAt: origExpiry,
      catalog: {
        groups: [{ id: 'g', title: 'Group' }],
        items: [{ id: 'stored', name: 'Stored', url: 'https://stored.example.com', groupId: 'g' }],
      },
    }))
    let calls = 0
    const fetchImpl = (async () => {
      calls += 1
      return new Response(JSON.stringify({
        groups: [{ id: 'g', title: 'Group' }],
        items: [{ id: 'fresh', name: 'Fresh', url: 'https://fresh.example.com', groupId: 'g' }],
      }), { status: 200, headers: { 'content-type': 'application/json' } })
    }) as unknown as typeof fetch

    const loader = createAppSwitcherLoader('/api/apps', { ttlMs: 60_000, storageKey: 'lk-test-ttl', fetchImpl })
    const first = await loader.load()
    expect(first.items[0]?.id).toBe('stored')
    expect(calls).toBe(0)

    await new Promise((r) => setTimeout(r, 70))
    const second = await loader.load()
    expect(second.items[0]?.id).toBe('fresh')
    expect(calls).toBe(1)
  })

  it('rejects non-ok and non-JSON responses', async () => {
    const errLoader = createAppSwitcherLoader('/api/apps', {
      fetchImpl: (async () => new Response('fail', { status: 503 })) as unknown as typeof fetch,
    })
    await expect(errLoader.load()).rejects.toThrow('503')

    const htmlLoader = createAppSwitcherLoader('/api/apps', {
      fetchImpl: (async () => new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } })) as unknown as typeof fetch,
    })
    await expect(htmlLoader.load()).rejects.toThrow('JSON')
  })
})
