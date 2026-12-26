const NON_CREDENTIAL_INPUT_ATTRS: Readonly<Record<string, string>> = Object.freeze({
  'data-1p-ignore': '',
  'data-lpignore': 'true',
  'data-bwignore': '',
  'data-form-type': 'other',
})

/**
 * Returns true for any non-empty trimmed `autocomplete` value other than `'off'`
 * (case-insensitive), indicating a credential or browser-autofill-enabled field.
 */
export function isCredentialAutocomplete(autocomplete?: string): boolean {
  if (typeof autocomplete !== 'string') return false
  const normalized = autocomplete.trim().toLowerCase()
  return normalized.length > 0 && normalized !== 'off'
}

/**
 * Returns password-manager suppression attributes for non-credential inputs,
 * or `{}` when `isCredentialAutocomplete(autocomplete)` is true.
 */
export function getNonCredentialInputAttrs(autocomplete?: string): Record<string, string> {
  if (isCredentialAutocomplete(autocomplete)) return {}
  return { ...NON_CREDENTIAL_INPUT_ATTRS }
}
