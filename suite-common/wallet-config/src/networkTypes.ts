import type { NetworkSymbol } from '@suite-common/networks';

export {
    asNetworkSymbol,
    TREZOR_CONNECT_BACKENDS,
    type AccountType,
    type BackendOption,
    type BackendType,
    type Explorer,
    type NetworkAccount,
    type NetworkFeature,
    type NetworkSymbol,
    type NetworkType,
    type ServerType,
    type TrezorConnectBackendType,
} from '@suite-common/networks';
export type { Network } from '@trezor/network-module-suite-common-types';

/**
 * Used for some edge cases where extension of NetworkSymbol is necessary.
 * Autocomplete is working as expected but can be passed any string.
 */
export type NetworkSymbolExtended = NetworkSymbol | (string & {});
