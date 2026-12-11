import type { IsSupportedNetworkDep } from './IsSupportedNetwork';
import type { AddressValidatorDep } from './createAddressValidator';
import type { EnhancePrecomposedTransactionDep } from './createEnhancePrecomposedTransaction';
import type { GetAccountSyncIntervalDep } from './createGetAccountSyncInterval';
import type { GetIconPathsDep } from './createGetIconPaths';
import type { GetNamedAddressSupportDep } from './createGetNamedAddressSupport';
import type { GetNetworkByCoingeckoIdDep } from './createGetNetworkByCoingeckoId';
import type { GetNetworkConfigDep } from './createGetNetworkConfig';
import type { IsWrappedNativeTokenDep } from './createIsWrappedNativeToken';
import type { LoadNetworkModulesDep } from './createLoadNetworkModules';
import type { NetworkIconDep } from './createNetworkIcon';
import type { SignTransactionDep } from './createSignTransaction';

export type NetworksServices = NetworkIconDep &
    GetIconPathsDep &
    IsSupportedNetworkDep &
    IsWrappedNativeTokenDep &
    AddressValidatorDep &
    GetAccountSyncIntervalDep &
    GetNamedAddressSupportDep &
    GetNetworkConfigDep &
    GetNetworkByCoingeckoIdDep &
    LoadNetworkModulesDep &
    EnhancePrecomposedTransactionDep &
    SignTransactionDep;

export type NetworksDep = { networks: NetworksServices };
