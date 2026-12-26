import { describe, expect, it } from 'bun:test'
import {
  getNonCredentialInputAttrs,
  isCredentialAutocomplete,
} from '../src/core/form.js'
import {
  getNonCredentialInputAttrs as getNonCredentialFromBarrel,
  isCredentialAutocomplete as isCredentialFromBarrel,
} from '../src/core/index.js'

const EXPECTED_IGNORE_ATTRS = {
  'data-1p-ignore': '',
  'data-lpignore': 'true',
  'data-bwignore': '',
  'data-form-type': 'other',
}

describe('form helpers', () => {
  it('re-exports form helpers from @linky/ui/core barrel', () => {
    expect(isCredentialFromBarrel).toBe(isCredentialAutocomplete)
    expect(getNonCredentialFromBarrel).toBe(getNonCredentialInputAttrs)
  })

  it('classifies autocomplete tokens per BaseInput credential rule', () => {
    for (const nonCred of [undefined, '', '   ', 'off', 'OFF', ' Off ']) {
      expect(isCredentialAutocomplete(nonCred)).toBe(false)
      expect(getNonCredentialInputAttrs(nonCred)).toEqual(EXPECTED_IGNORE_ATTRS)
    }

    for (const cred of [
      'email',
      'username',
      'current-password',
      'new-password',
      'one-time-code',
      'organization',
      ' username ',
    ]) {
      expect(isCredentialAutocomplete(cred)).toBe(true)
      expect(getNonCredentialInputAttrs(cred)).toEqual({})
    }
  })

  it('returns fresh non-aliased objects on each call', () => {
    const a = getNonCredentialInputAttrs('off')
    const b = getNonCredentialInputAttrs('')
    expect(a).not.toBe(b)
    a['data-1p-ignore'] = 'mutated'
    expect(getNonCredentialInputAttrs('off')['data-1p-ignore']).toBe('')
  })
})
