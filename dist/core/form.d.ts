/**
 * Returns true for any non-empty trimmed `autocomplete` value other than `'off'`
 * (case-insensitive), indicating a credential or browser-autofill-enabled field.
 */
export declare function isCredentialAutocomplete(autocomplete?: string): boolean;
/**
 * Returns password-manager suppression attributes for non-credential inputs,
 * or `{}` when `isCredentialAutocomplete(autocomplete)` is true.
 */
export declare function getNonCredentialInputAttrs(autocomplete?: string): Record<string, string>;
