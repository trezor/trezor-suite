/**
 * Adds the `0x` prefix to a hex string that doesn't have it. A string that starts with `0x` or `0X`
 * is returned as it is, an empty string becomes `0x`. The string isn't validated, see `isHex`.
 */
export const addHexPrefix = (hex: string): `0x${string}` =>
    hex.slice(0, 2).toLowerCase() === '0x' ? (hex as `0x${string}`) : `0x${hex}`;
