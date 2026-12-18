import type { Branded } from '@trezor/type-utils';

/**
 * An address validated for one of the Ethereum module's networks: Ethereum and the other EVM chains
 * it serves. The type does not say which one.
 */
export type EthereumLikeAddress = `0x${string}` & Branded<'EthereumLikeAddress'>;
