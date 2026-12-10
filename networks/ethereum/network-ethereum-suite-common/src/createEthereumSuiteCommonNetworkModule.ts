import { isWrappedNativeToken } from '@trezor/network-ethereum/constants';
import { ethereumAssets } from '@trezor/network-ethereum-assets';
import { supportedEthereumNetworks } from '@trezor/network-ethereum-types';
import {
    type SuiteCommonNetworkModule,
    createNetworkModule,
} from '@trezor/network-module-suite-common-types';

import { ethereumValidator } from './addressValidator/ethereumAddressValidator';
import {
    type EthereumNamedAddressResolverCompositionRootDeps,
    createEthereumNamedAddressResolverCompositionRoot,
} from './namedAddress/createEthereumNamedAddressResolverCompositionRoot';
import { getAccountSyncInterval, getNetworkConfig } from './networkConfig';
import {
    type EthereumSignTransactionDeps,
    createEthereumSignTransaction,
} from './send/signEthereumTransaction';

export type EthereumSuiteCommonNetworkModuleDeps = EthereumNamedAddressResolverCompositionRootDeps &
    EthereumSignTransactionDeps;

export type EthereumSuiteCommonNetworkModule = SuiteCommonNetworkModule;

export const createEthereumSuiteCommonNetworkModule = (
    deps: EthereumSuiteCommonNetworkModuleDeps,
): EthereumSuiteCommonNetworkModule => {
    const { ethereumNamedAddressResolver } =
        createEthereumNamedAddressResolverCompositionRoot(deps);

    return createNetworkModule(supportedEthereumNetworks, {
        icon: {
            ...ethereumAssets,
            getTokenLogoIdentifiers: (_symbol, contract) => [contract.toLowerCase()],
        },
        isWrappedNativeToken,
        addressValidator: ethereumValidator,
        namedAddressResolver: ethereumNamedAddressResolver,
        getNetworkConfig,
        getAccountSyncInterval,
        signTransaction: createEthereumSignTransaction(deps),
    });
};
