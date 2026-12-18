import type { Branded } from '@trezor/type-utils';

/** An address validated for Cardano, legacy (Byron) or bech32 (Shelley). */
export type CardanoAddress = string & Branded<'CardanoAddress'>;
