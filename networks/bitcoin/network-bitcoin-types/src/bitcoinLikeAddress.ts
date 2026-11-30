import type { Branded } from '@trezor/type-utils';

/**
 * An address validated for one of the Bitcoin module's networks: Bitcoin and its testnets,
 * Litecoin, Dogecoin, Zcash or Bitcoin Cash. The type does not say which one.
 */
export type BitcoinLikeAddress = string & Branded<'BitcoinLikeAddress'>;
