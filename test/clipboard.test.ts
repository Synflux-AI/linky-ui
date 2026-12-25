import { describe, expect, it } from 'bun:test'
import { copyText, type ClipboardDocumentLike, type ClipboardTextareaLike } from '../src/core/clipboard.js'
import * as core from '../src/core/index.js'

function createMockDoc(execImpl: (cmd: string) => boolean) {
  const nodes: ClipboardTextareaLike[] = []
  let removed = 0
  let restoredFocus = 0
  let selected = false
  let selectedRange: [number, number] | null = null
  let readOnlySeen: boolean | undefined
  let valueSeen = ''
  const prevActive = { focus: () => { restoredFocus += 1 } }
  const doc: ClipboardDocumentLike = {
    activeElement: prevActive,
    body: {
      appendChild(node) { nodes.push(node) },
      removeChild(node) {
        const i = nodes.indexOf(node)
        if (i >= 0) { nodes.splice(i, 1); removed += 1 }
      },
    },
    createElement() {
      const el: ClipboardTextareaLike = {
        value: '',
        style: {},
        setAttribute() {},
        focus() {},
        select() { selected = true },
        setSelectionRange(a, b) { selectedRange = [a, b] },
        remove() {
          const i = nodes.indexOf(el)
          if (i >= 0) { nodes.splice(i, 1); removed += 1 }
        },
      }
      Object.defineProperty(el, 'readOnly', {
        get: () => readOnlySeen,
        set: (v: boolean) => { readOnlySeen = v },
      })
      Object.defineProperty(el, 'value', {
        get: () => valueSeen,
        set: (v: string) => { valueSeen = v },
      })
      return el
    },
    execCommand: execImpl,
  }
  return {
    doc,
    nodes,
    stats: () => ({ removed, restoredFocus, selected, selectedRange, readOnlySeen, valueSeen }),
  }
}

describe('core/clipboard', () => {
  it('re-exports copyText from src/core/index', () => {
    expect(core.copyText).toBe(copyText)
  })

  it('uses navigator.clipboard.writeText with proper this binding', async () => {
    const written: string[] = []
    const clip = {
      async writeText(text: string) {
        if (this !== clip) throw new TypeError('Illegal invocation')
        written.push(text)
      },
    }
    expect(await copyText('hello', { navigator: { clipboard: clip }, doc: null })).toBe(true)
    expect(await copyText('', { navigator: { clipboard: clip }, doc: null })).toBe(true)
    expect(written).toEqual(['hello', ''])
  })

  it('falls back to readonly textarea + execCommand when clipboard API is missing or rejects', async () => {
    const m1 = createMockDoc((cmd) => cmd === 'copy')
    expect(await copyText('tok-1', { navigator: {}, doc: m1.doc })).toBe(true)
    expect(m1.nodes).toHaveLength(0)
    expect(m1.stats()).toEqual({ removed: 1, restoredFocus: 1, selected: true, selectedRange: [0, 5], readOnlySeen: true, valueSeen: 'tok-1' })

    const m2 = createMockDoc((cmd) => cmd === 'copy')
    const rejecting = { clipboard: { async writeText() { throw new Error('denied') } } }
    expect(await copyText('tok-2', { navigator: rejecting, doc: m2.doc })).toBe(true)
    expect(m2.nodes).toHaveLength(0)
    expect(m2.stats().valueSeen).toBe('tok-2')
  })

  it('cleans up DOM and returns false when execCommand returns false or throws', async () => {
    const mFalse = createMockDoc(() => false)
    expect(await copyText('x', { navigator: null, doc: mFalse.doc })).toBe(false)
    expect(mFalse.nodes).toHaveLength(0)
    expect(mFalse.stats().removed).toBe(1)

    const mThrow = createMockDoc(() => { throw new Error('boom') })
    expect(await copyText('x', { navigator: null, doc: mThrow.doc })).toBe(false)
    expect(mThrow.nodes).toHaveLength(0)
    expect(mThrow.stats().removed).toBe(1)
    expect(mThrow.stats().restoredFocus).toBe(1)
  })

  it('is SSR-safe and never throws without navigator or document', async () => {
    expect(await copyText('ssr', { navigator: null, doc: null })).toBe(false)
  })
})
