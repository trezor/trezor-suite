import type { SuiteCommonNetworkConfig } from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';

// Keep serializable configuration in Redux; module implementations and services remain in DI.
export type NetworkMetadata = SuiteCommonNetworkConfig & { readonly symbol: NetworkSymbol };
