import type { FunctionComponent } from 'react';

import type { SuiteCommonNetworkModule } from '@trezor/network-module-suite-common-types';
import { createNarrowComponent } from '@trezor/network-module-types';

import type { AssetActivation } from './AssetActivation';
import type { SignVerify } from './SignVerify';
import type { SuiteNetworkModule } from './SuiteNetworkModule';

export type NetworkModuleSuiteDefinition<TNetworkSymbol extends string> = {
    Host?: FunctionComponent;
    signVerify?: SignVerify<TNetworkSymbol>;
    assetActivation?: AssetActivation;
};

export const createNetworkModuleSuite = <
    TSuiteCommonNetworkModule extends SuiteCommonNetworkModule,
    TNetworkSymbol extends string,
>(
    common: TSuiteCommonNetworkModule,
    supportedNetworks: readonly TNetworkSymbol[],
    definition: NetworkModuleSuiteDefinition<NoInfer<TNetworkSymbol>>,
): SuiteNetworkModule<TSuiteCommonNetworkModule> => {
    const narrowComponent = createNarrowComponent(supportedNetworks);

    const networkSignVerify = definition.signVerify;

    return {
        getSupportedNetworks: common.getSupportedNetworks,
        getCommon: () => common,
        Host: definition.Host ?? null,
        signVerify: networkSignVerify
            ? {
                  Sign: narrowComponent(networkSignVerify.Sign),
                  Verify: networkSignVerify.Verify && narrowComponent(networkSignVerify.Verify),
              }
            : null,
        assetActivation: definition.assetActivation ?? null,
    };
};
