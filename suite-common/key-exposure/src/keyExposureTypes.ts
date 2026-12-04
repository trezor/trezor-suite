/**
 * How the public key behind an address became visible on chain.
 *
 * - `spent-from` — the address was used as a transaction input, which reveals the public key that
 *   the output script had only committed to as a hash.
 * - `key-visible` — the output script itself carries the (tweaked) public key, so it is visible
 *   from the moment the address is funded.
 */
export type KeyExposure = 'spent-from' | 'key-visible';

/**
 * Whether an account's script type hides the public key behind a hash until the first spend.
 * `unknown` means the derivation path is not one we recognise, so no claim can be made.
 */
export type AccountKeyExposureTier = 'hash-protected' | 'key-visible' | 'unknown';

/** Exposed addresses of an account, keyed by address. */
export type ExposedAddresses = Record<string, KeyExposure | undefined>;
