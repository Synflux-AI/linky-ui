export interface ClipboardLike {
  writeText?(text: string): Promise<void>
}

export interface ClipboardNavigatorLike {
  clipboard?: ClipboardLike | null
}

export interface ClipboardTextareaLike {
  value: string
  readOnly?: boolean
  style?: {
    position?: string
    top?: string
    left?: string
    opacity?: string
    pointerEvents?: string
  }
  setAttribute?(name: string, value: string): void
  focus?(options?: { preventScroll?: boolean }): void
  select?(): void
  setSelectionRange?(start: number, end: number): void
  remove?(): void
}

export interface ClipboardBodyLike {
  appendChild?(node: ClipboardTextareaLike): unknown
  removeChild?(node: ClipboardTextareaLike): unknown
}

export interface ClipboardDocumentLike {
  body?: ClipboardBodyLike | null
  activeElement?: unknown
  createElement?(tagName: 'textarea'): ClipboardTextareaLike
  execCommand?(commandId: string): boolean
}

export interface CopyTextOptions {
  navigator?: ClipboardNavigatorLike | null
  doc?: ClipboardDocumentLike | Document | null
}

/**
 * Copies text using `navigator.clipboard.writeText`, falling back to a temporary
 * readonly `<textarea>` and `execCommand('copy')`. SSR-safe and never throws.
 */
export async function copyText(text: string, options: CopyTextOptions = {}): Promise<boolean> {
  const nav: ClipboardNavigatorLike | null =
    options.navigator === undefined
      ? (typeof navigator !== 'undefined' ? (navigator as unknown as ClipboardNavigatorLike) : null)
      : options.navigator

  try {
    const clip = nav?.clipboard
    const writeText = clip?.writeText
    if (typeof writeText === 'function') {
      await writeText.call(clip, text)
      return true
    }
  } catch {
    // Fall back to execCommand('copy') below.
  }

  const doc = (
    options.doc === undefined
      ? (typeof document !== 'undefined' ? document : null)
      : options.doc
  ) as ClipboardDocumentLike | null

  if (
    !doc ||
    typeof doc.createElement !== 'function' ||
    typeof doc.execCommand !== 'function' ||
    !doc.body?.appendChild
  ) {
    return false
  }

  const prevActive = doc.activeElement as { focus?: (opts?: { preventScroll?: boolean }) => void } | null | undefined
  let textarea: ClipboardTextareaLike | null = null
  let appended = false

  try {
    textarea = doc.createElement('textarea')
    textarea.value = text
    textarea.readOnly = true
    textarea.setAttribute?.('readonly', '')
    textarea.setAttribute?.('aria-hidden', 'true')
    if (textarea.style) {
      textarea.style.position = 'fixed'
      textarea.style.top = '-9999px'
      textarea.style.left = '-9999px'
      textarea.style.opacity = '0'
      textarea.style.pointerEvents = 'none'
    }
    doc.body.appendChild(textarea)
    appended = true
    textarea.focus?.({ preventScroll: true })
    textarea.select?.()
    textarea.setSelectionRange?.(0, text.length)
    return Boolean(doc.execCommand('copy'))
  } catch {
    return false
  } finally {
    if (textarea && appended) {
      try {
        if (typeof textarea.remove === 'function') {
          textarea.remove()
        } else {
          doc.body?.removeChild?.(textarea)
        }
      } catch {
        // Ignore cleanup errors.
      }
    }
    if (prevActive && prevActive !== textarea && typeof prevActive.focus === 'function') {
      try {
        prevActive.focus({ preventScroll: true })
      } catch {
        // Ignore focus restoration errors.
      }
    }
  }
}
