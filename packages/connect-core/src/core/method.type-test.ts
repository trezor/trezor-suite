import type { CoreMethodKeys } from '@trezor/connect-common';

import type * as Methods from '../api';
import type * as CardanoMethods from '../api/cardano/api';
import type * as EthereumMethods from '../api/ethereum/api';
import type * as MoneroMethods from '../api/monero/api';
import type * as RippleMethods from '../api/ripple/api';
import type * as SolanaMethods from '../api/solana/api';
import type * as StellarMethods from '../api/stellar/api';
import type * as TronMethods from '../api/tron/api';

type AssertNever<T extends never> = T;

// The methods Connect core serves are exactly the methods typed as its own.
type ImplementedMethod =
    // Served by onCallFirmwareUpdate instead of getMethod.
    | 'firmwareUpdate'
    | keyof typeof Methods
    | keyof typeof CardanoMethods
    | keyof typeof EthereumMethods
    | keyof typeof MoneroMethods
    | keyof typeof RippleMethods
    | keyof typeof SolanaMethods
    | keyof typeof StellarMethods
    | keyof typeof TronMethods;

export type CoreMethodMissingGuard = AssertNever<Exclude<CoreMethodKeys, ImplementedMethod>>;
export type CoreMethodExtraGuard = AssertNever<Exclude<ImplementedMethod, CoreMethodKeys>>;
